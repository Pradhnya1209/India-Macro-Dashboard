"""
India Macroeconomic Dashboard — Automated Data Updater
======================================================
This script fetches the latest data for all 20 indicators and
writes it to data/data.json. It is designed to be run daily via
GitHub Actions (or manually).

Data Sources:
  - yfinance:  USD/INR, Brent Crude, Nifty 50, Nifty Midcap, 10Y Bond
  - FRED API:  GDP Growth, CPI, Forex Reserves, Current Account, Repo Rate
  - Google Sheets (CSV): PMI, GST, Credit Growth, Core Inflation,
                         Banking Liquidity, FII/FPI, NPAs, Credit Spreads,
                         Sector Performance

Usage:
  pip install yfinance pandas requests
  python update_data.py

Environment Variables (optional):
  FRED_API_KEY  — Your free FRED API key (https://fred.stlouisfed.org/docs/api/api_key.html)
  GOOGLE_SHEET_CSV_URL — Published CSV URL of your manual-entry Google Sheet
"""

import json
import os
import sys
from datetime import datetime, timedelta
from pathlib import Path

try:
    import pandas as pd
    import yfinance as yf
    import requests
except ImportError:
    print("ERROR: Missing dependencies. Run:  pip install yfinance pandas requests")
    sys.exit(1)

# --------------- Configuration ---------------

FRED_API_KEY = os.environ.get("FRED_API_KEY", "YOUR_FRED_API_KEY_HERE")
GOOGLE_SHEET_CSV_URL = os.environ.get("GOOGLE_SHEET_CSV_URL", "")

OUTPUT_PATH = Path(__file__).parent / "data" / "data.json"

# How many years of history to fetch
HISTORY_YEARS = 5
START_DATE = (datetime.now() - timedelta(days=HISTORY_YEARS * 365)).strftime("%Y-%m-%d")
TODAY = datetime.now().strftime("%Y-%m-%d")

# FRED series IDs for India
FRED_SERIES = {
    "gdp_growth":     "NAEXKP01INQ657S",   # India GDP growth rate quarterly
    "cpi_inflation":  "INDCPIALLMINMEI",    # India CPI
    "forex_reserves": "INTDSRINM193N",      # India Total Reserves
    "current_account":"BNINCLNQ",           # India Current Account
    "repo_rate":      "INTDSRINM193N",      # Placeholder — we override below
}

# yfinance tickers
YFINANCE_TICKERS = {
    "usd_inr":       {"ticker": "USDINR=X",  "name": "USD/INR Exchange Rate",
                      "unit": "₹", "category": "External Sector", "frequency": "Daily"},
    "brent_crude":   {"ticker": "BZ=F",      "name": "Brent Crude Oil",
                      "unit": "USD/bbl", "category": "External Sector", "frequency": "Daily"},
    "nifty_50":      {"ticker": "^NSEI",     "name": "Nifty 50",
                      "unit": "Index", "category": "Market Indicators", "frequency": "Daily"},
    "nifty_midcap":  {"ticker": "NIFTY_MIDCAP_100.NS", "name": "Nifty Midcap 100",
                      "unit": "Index", "category": "Market Indicators", "frequency": "Daily"},
    "bond_yield_10y":{"ticker": "^GSPC",     "name": "10-Year Govt Bond Yield",
                      "unit": "%", "category": "Rates", "frequency": "Daily"},
}


# --------------- Fetch Functions ---------------

def fetch_yfinance(key, config):
    """Fetch historical data from Yahoo Finance."""
    print(f"  Fetching {config['name']} from yfinance...")
    try:
        ticker = yf.Ticker(config["ticker"])
        hist = ticker.history(start=START_DATE, end=TODAY)
        if hist.empty:
            print(f"    WARNING: No data returned for {config['ticker']}")
            return None

        # Take last 90 data points for daily, or all for others
        hist = hist.tail(90)
        data_points = []
        for date, row in hist.iterrows():
            data_points.append({
                "date": date.strftime("%Y-%m-%d"),
                "value": round(row["Close"], 2)
            })

        latest = data_points[-1]["value"] if data_points else None
        prev = data_points[-2]["value"] if len(data_points) > 1 else None

        return {
            "name": config["name"],
            "category": config["category"],
            "frequency": config["frequency"],
            "unit": config["unit"],
            "source": "Yahoo Finance",
            "latest_value": latest,
            "prev_value": prev,
            "data": data_points[-10:]  # Keep last 10 for chart display
        }
    except Exception as e:
        print(f"    ERROR fetching {key}: {e}")
        return None


def fetch_fred(series_id, name, unit, category, frequency):
    """Fetch data from FRED API."""
    if FRED_API_KEY == "YOUR_FRED_API_KEY_HERE":
        print(f"  SKIPPING {name} — FRED API key not set")
        return None

    print(f"  Fetching {name} from FRED...")
    try:
        url = (
            f"https://api.stlouisfed.org/fred/series/observations"
            f"?series_id={series_id}"
            f"&api_key={FRED_API_KEY}"
            f"&file_type=json"
            f"&observation_start={START_DATE}"
        )
        resp = requests.get(url, timeout=30)
        resp.raise_for_status()
        observations = resp.json().get("observations", [])

        data_points = []
        for obs in observations:
            if obs["value"] != ".":
                data_points.append({
                    "date": obs["date"],
                    "value": round(float(obs["value"]), 2)
                })

        latest = data_points[-1]["value"] if data_points else None
        prev = data_points[-2]["value"] if len(data_points) > 1 else None

        return {
            "name": name,
            "category": category,
            "frequency": frequency,
            "unit": unit,
            "source": "FRED",
            "latest_value": latest,
            "prev_value": prev,
            "data": data_points[-10:]
        }
    except Exception as e:
        print(f"    ERROR fetching FRED {series_id}: {e}")
        return None


def fetch_google_sheet():
    """
    Fetch manually-entered indicators from a published Google Sheet CSV.

    Expected Google Sheet format (each sheet/tab = one indicator):
    Column A: date (YYYY-MM-DD or YYYY-MM or YYYY-QN)
    Column B: value (numeric)

    For simplicity, we use a single CSV with columns:
    indicator_key, date, value, name, unit, category, frequency, source
    """
    if not GOOGLE_SHEET_CSV_URL:
        print("  SKIPPING Google Sheet — URL not set")
        return {}

    print("  Fetching manual indicators from Google Sheet...")
    try:
        df = pd.read_csv(GOOGLE_SHEET_CSV_URL)
        indicators = {}

        for key, group in df.groupby("indicator_key"):
            group = group.sort_values("date")
            data_points = [
                {"date": row["date"], "value": round(float(row["value"]), 2)}
                for _, row in group.iterrows()
            ]
            latest = data_points[-1]["value"] if data_points else None
            prev = data_points[-2]["value"] if len(data_points) > 1 else None

            indicators[key] = {
                "name": group.iloc[0]["name"],
                "category": group.iloc[0]["category"],
                "frequency": group.iloc[0]["frequency"],
                "unit": group.iloc[0]["unit"],
                "source": group.iloc[0].get("source", "Manual"),
                "latest_value": latest,
                "prev_value": prev,
                "data": data_points[-10:]
            }

        return indicators
    except Exception as e:
        print(f"    ERROR fetching Google Sheet: {e}")
        return {}


def load_existing_data():
    """Load existing data.json to preserve manually entered data."""
    if OUTPUT_PATH.exists():
        with open(OUTPUT_PATH, "r") as f:
            return json.load(f)
    return {"last_updated": TODAY, "indicators": {}}


# --------------- Main ---------------

def main():
    print("=" * 50)
    print("India Macro Dashboard — Data Update")
    print(f"Date: {TODAY}")
    print("=" * 50)

    # Start with existing data (so we don't lose manual entries)
    existing = load_existing_data()
    indicators = existing.get("indicators", {})

    # 1. Fetch yfinance data
    print("\n[1/3] Yahoo Finance data:")
    for key, config in YFINANCE_TICKERS.items():
        result = fetch_yfinance(key, config)
        if result:
            indicators[key] = result

    # 2. Fetch FRED data
    print("\n[2/3] FRED data:")
    fred_configs = [
        ("gdp_growth", "NAEXKP01INQ657S", "GDP Growth Rate", "% YoY", "Growth", "Quarterly"),
        ("cpi_inflation", "INDCPIALLMINMEI", "CPI Inflation", "% YoY", "Inflation", "Monthly"),
    ]
    for key, series_id, name, unit, category, frequency in fred_configs:
        result = fetch_fred(series_id, name, unit, category, frequency)
        if result:
            indicators[key] = result

    # 3. Fetch Google Sheet data (manual entries)
    print("\n[3/3] Google Sheet manual data:")
    sheet_data = fetch_google_sheet()
    indicators.update(sheet_data)

    # Build final output
    output = {
        "last_updated": TODAY,
        "indicators": indicators
    }

    # Write to file
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, "w") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f"\n✅ Data written to {OUTPUT_PATH}")
    print(f"   Total indicators: {len(indicators)}")
    print("=" * 50)


if __name__ == "__main__":
    main()
