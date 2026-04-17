# 🇮🇳 India Macroeconomic Dashboard

A beautiful, automated web dashboard that tracks **20 key macroeconomic indicators** for India. The dashboard updates itself daily — zero maintenance required.

![Dashboard Preview](https://img.shields.io/badge/Status-Live-brightgreen) ![Auto Update](https://img.shields.io/badge/Updates-Daily%207AM%20IST-blue)

---

## 📊 Indicators Tracked

| Category | Indicators |
|----------|-----------|
| **Growth** | GDP Growth, PMI Manufacturing, PMI Services, Credit Growth, GST Collections |
| **Inflation** | CPI Inflation, Core Inflation |
| **Rates** | Repo Rate, 10-Year Bond Yield, Yield Curve Spread |
| **External Sector** | USD/INR, Brent Crude, Forex Reserves, Current Account Deficit |
| **Liquidity** | Banking System Liquidity, FII/FPI Flows |
| **Markets** | Nifty 50, Nifty Midcap 100, Sector Performance |
| **Risk** | NPA Ratio, Credit Spreads |

---

## 🚀 How to Put This Online (Step-by-Step for Non-Technical Users)

### Step 1: Create a GitHub Account (Free)
1. Go to [github.com](https://github.com) and click **Sign Up**
2. Create a free account with your email

### Step 2: Create a New Repository
1. Click the **+** icon (top-right) → **New repository**
2. Name it: `india-macro-dashboard`
3. Set it to **Public**
4. Click **Create repository**

### Step 3: Upload the Dashboard Files
1. On your new repository page, click **"uploading an existing file"**
2. Drag and drop **ALL** the files and folders from this `india_macro_dashboard` folder
3. Click **Commit changes**

### Step 4: Enable GitHub Pages (Makes it a Website)
1. Go to your repository → **Settings** tab
2. In the left sidebar, click **Pages**
3. Under "Source", select **Deploy from a branch**
4. Select **main** branch and **/ (root)** folder
5. Click **Save**
6. Wait 2-3 minutes. Your dashboard is now live at:
   `https://YOUR-USERNAME.github.io/india-macro-dashboard/`

### Step 5: Set Up Auto-Updates (One-Time Setup)

#### A. Get a Free FRED API Key
1. Go to [https://fredaccount.stlouisfed.org/apikeys](https://fredaccount.stlouisfed.org/apikeys)
2. Create a free account and request an API key
3. Copy the key

#### B. Add the Key to GitHub
1. Go to your repository → **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**
3. Name: `FRED_API_KEY`, Value: paste your FRED key
4. Click **Add secret**

#### C. (Optional) Set Up Google Sheet for Manual Indicators
Some indicators (PMI, GST, NPA, etc.) cannot be fetched automatically from free APIs. You can enter them manually in a Google Sheet:

1. Create a new Google Sheet with these columns:
   `indicator_key | date | value | name | unit | category | frequency | source`
2. Go to **File → Share → Publish to web** → Choose **CSV** → Click **Publish**
3. Copy the CSV URL
4. Add it as a GitHub secret: Name: `GOOGLE_SHEET_CSV_URL`, Value: the CSV URL

### Step 6: Done! 🎉
- The dashboard will automatically update every day at **7:00 AM IST**
- You can also trigger a manual update anytime: Go to **Actions** tab → **Update Macro Dashboard Data** → **Run workflow**

---

## 🏗️ Project Structure

```
india_macro_dashboard/
├── index.html              ← Dashboard web page
├── css/styles.css          ← Styling (dark premium theme)
├── js/app.js               ← Chart rendering logic
├── data/data.json          ← The database (auto-generated)
├── update_data.py          ← Python script that fetches data
├── .github/workflows/
│   └── update_data.yml     ← Scheduled auto-update config
└── README.md               ← This file
```

## 📝 How to Add a New Indicator

1. Add the data to the Google Sheet (if manual) or add a new entry in `update_data.py`
2. Add a new `<div class="chart-card">` block in `index.html` under the appropriate section
3. The JavaScript in `app.js` will automatically pick it up and render a chart

---

## 🛠️ Tech Stack
- **Frontend**: HTML + CSS + JavaScript + [Chart.js](https://www.chartjs.org/)
- **Data**: [Yahoo Finance](https://finance.yahoo.com/), [FRED API](https://fred.stlouisfed.org/), Google Sheets
- **Hosting**: [GitHub Pages](https://pages.github.com/) (Free)
- **Automation**: [GitHub Actions](https://github.com/features/actions) (Free)
