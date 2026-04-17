/* ========================================
   India Macro Dashboard — Chart Renderer
   ======================================== */

(function () {
    'use strict';

    // ---- Color definitions ----
    const COLORS = {
        indigo:  { line: '#818cf8', fill: 'rgba(129, 140, 248, 0.12)' },
        cyan:    { line: '#22d3ee', fill: 'rgba(34, 211, 238, 0.12)' },
        emerald: { line: '#34d399', fill: 'rgba(52, 211, 153, 0.12)' },
        amber:   { line: '#fbbf24', fill: 'rgba(251, 191, 36, 0.12)' },
        rose:    { line: '#fb7185', fill: 'rgba(251, 113, 133, 0.12)' },
        violet:  { line: '#a78bfa', fill: 'rgba(167, 139, 250, 0.12)' },
        sky:     { line: '#38bdf8', fill: 'rgba(56, 189, 248, 0.12)' },
        orange:  { line: '#fb923c', fill: 'rgba(251, 146, 60, 0.12)' },
    };

    // Map each indicator to a color
    const COLOR_MAP = {
        gdp_growth:        COLORS.indigo,
        pmi_manufacturing: COLORS.cyan,
        pmi_services:      COLORS.emerald,
        credit_growth:     COLORS.amber,
        gst_collections:   COLORS.violet,
        cpi_inflation:     COLORS.rose,
        core_inflation:    COLORS.orange,
        repo_rate:         COLORS.indigo,
        bond_yield_10y:    COLORS.cyan,
        yield_curve_spread:COLORS.amber,
        usd_inr:           COLORS.emerald,
        brent_crude:       COLORS.orange,
        forex_reserves:    COLORS.sky,
        current_account:   COLORS.rose,
        banking_liquidity: COLORS.cyan,
        fii_fpi_flows:     COLORS.violet,
        nifty_50:          COLORS.indigo,
        nifty_midcap:      COLORS.emerald,
        npa_ratio:         COLORS.rose,
        credit_spread:     COLORS.amber,
    };

    // Key scorecards to display at the top
    const SCORECARD_KEYS = [
        'gdp_growth', 'cpi_inflation', 'repo_rate', 'usd_inr',
        'brent_crude', 'nifty_50', 'forex_reserves'
    ];

    // Category mapping for tab filtering
    const CATEGORY_MAP = {
        growth:    'Growth',
        inflation: 'Inflation',
        rates:     'Rates',
        external:  'External Sector',
        liquidity: 'Liquidity',
        markets:   'Market Indicators',
        risk:      'Financial System Risk',
    };

    // ---- Chart.js Global Config ----
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.font.size = 11;
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(15, 23, 42, 0.9)';
    Chart.defaults.plugins.tooltip.borderColor = 'rgba(99, 102, 241, 0.3)';
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.titleFont = { family: "'Inter', sans-serif", weight: '600', size: 12 };
    Chart.defaults.plugins.tooltip.bodyFont = { family: "'Inter', sans-serif", size: 11 };

    // ---- Helpers ----
    function formatValue(val, unit) {
        if (val === null || val === undefined) return '—';
        if (unit === '₹ Crore' || unit === '₹ Lakh Crore') {
            return (val < 0 ? '−' : '') + Math.abs(val).toLocaleString('en-IN');
        }
        if (unit === 'USD Billion' || unit === 'USD/bbl') {
            return val.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        }
        if (unit === 'Index') {
            return val.toLocaleString('en-IN');
        }
        if (unit === 'bps') {
            return val.toString();
        }
        return val.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
    }

    function getUnitPrefix(unit) {
        if (unit === '₹') return '₹';
        if (unit === 'USD/bbl') return '$';
        if (unit === 'USD Billion') return '$';
        if (unit === '₹ Lakh Crore') return '₹';
        if (unit === '₹ Crore') return '₹';
        return '';
    }

    function getUnitSuffix(unit) {
        if (unit === '% YoY' || unit === '%' || unit === '% of GDP' || unit === '% Change (MTD)') return '%';
        if (unit === 'bps') return ' bps';
        if (unit === 'USD Billion') return 'B';
        if (unit === '₹ Lakh Crore') return ' L Cr';
        if (unit === '₹ Crore') return ' Cr';
        if (unit === 'USD/bbl') return '';
        return '';
    }

    function changeDirection(latest, prev, key) {
        if (latest === null || prev === null) return 'neutral';
        const diff = latest - prev;
        // For some indicators, "down" is good
        const invertedKeys = ['cpi_inflation', 'core_inflation', 'npa_ratio', 'credit_spread', 'usd_inr', 'brent_crude'];
        if (invertedKeys.includes(key)) {
            return diff < 0 ? 'up' : diff > 0 ? 'down' : 'neutral';
        }
        // For current_account, less negative is good
        if (key === 'current_account') {
            return diff > 0 ? 'up' : diff < 0 ? 'down' : 'neutral';
        }
        return diff > 0 ? 'up' : diff < 0 ? 'down' : 'neutral';
    }

    function changeArrow(dir) {
        if (dir === 'up') return '▲';
        if (dir === 'down') return '▼';
        return '—';
    }

    function changePercent(latest, prev) {
        if (!prev || prev === 0) return '';
        const pct = ((latest - prev) / Math.abs(prev) * 100).toFixed(1);
        return (pct > 0 ? '+' : '') + pct + '%';
    }

    // ---- Build Scorecards ----
    function buildScorecards(indicators) {
        const container = document.getElementById('scorecardsRow');
        container.innerHTML = '';

        SCORECARD_KEYS.forEach(key => {
            const ind = indicators[key];
            if (!ind) return;

            const dir = changeDirection(ind.latest_value, ind.prev_value, key);
            const prefix = getUnitPrefix(ind.unit);
            const suffix = getUnitSuffix(ind.unit);
            const pct = changePercent(ind.latest_value, ind.prev_value);

            const card = document.createElement('div');
            card.className = 'scorecard';
            card.innerHTML = `
                <div class="scorecard-label">${ind.name}</div>
                <div class="scorecard-value">${prefix}${formatValue(ind.latest_value, ind.unit)}${suffix}</div>
                <div class="scorecard-change change-${dir}">
                    ${changeArrow(dir)} ${pct}
                </div>
            `;
            container.appendChild(card);
        });
    }

    // ---- Render a Line/Bar Chart ----
    function renderChart(key, indicator) {
        const canvas = document.getElementById('chart-' + key);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const color = COLOR_MAP[key] || COLORS.indigo;

        // Handle sector_performance specially as a horizontal bar chart
        if (key === 'sector_performance' && indicator.sectors) {
            const sectors = indicator.sectors;
            const labels = sectors.map(s => s.name);
            const values = sectors.map(s => s.value);
            const bgColors = values.map(v => v >= 0 ? 'rgba(52, 211, 153, 0.7)' : 'rgba(251, 113, 133, 0.7)');
            const borderColors = values.map(v => v >= 0 ? '#34d399' : '#fb7185');

            new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        data: values,
                        backgroundColor: bgColors,
                        borderColor: borderColors,
                        borderWidth: 1,
                        borderRadius: 4,
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            grid: { color: 'rgba(148, 163, 184, 0.06)' },
                            ticks: { callback: v => v + '%' }
                        },
                        y: {
                            grid: { display: false },
                            ticks: { font: { weight: '500' } }
                        }
                    },
                    plugins: {
                        tooltip: {
                            callbacks: {
                                label: ctx => ctx.raw.toFixed(1) + '%'
                            }
                        }
                    }
                }
            });
            return;
        }

        // Standard line chart for all others
        if (!indicator.data || indicator.data.length === 0) return;

        const labels = indicator.data.map(d => d.date);
        const values = indicator.data.map(d => d.value);

        // Determine chart type: bar for FII flows and GST, line for others
        const barKeys = ['fii_fpi_flows', 'gst_collections'];
        const isBar = barKeys.includes(key);

        // For FII flows, color bars by positive/negative
        let bgColors, borderColors;
        if (key === 'fii_fpi_flows') {
            bgColors = values.map(v => v >= 0 ? 'rgba(52, 211, 153, 0.6)' : 'rgba(251, 113, 133, 0.6)');
            borderColors = values.map(v => v >= 0 ? '#34d399' : '#fb7185');
        } else if (isBar) {
            bgColors = color.fill.replace('0.12', '0.5');
            borderColors = color.line;
        }

        const dataset = isBar ? {
            data: values,
            backgroundColor: bgColors,
            borderColor: borderColors,
            borderWidth: 1,
            borderRadius: 4,
        } : {
            data: values,
            borderColor: color.line,
            backgroundColor: color.fill,
            borderWidth: 2.5,
            pointRadius: 3,
            pointHoverRadius: 6,
            pointBackgroundColor: color.line,
            pointBorderColor: 'rgba(10, 14, 26, 0.8)',
            pointBorderWidth: 2,
            fill: true,
            tension: 0.35,
        };

        // Threshold line plugin for PMI (at 50)
        const plugins = [];
        if (indicator.threshold !== undefined) {
            plugins.push({
                id: 'thresholdLine',
                beforeDraw(chart) {
                    const yScale = chart.scales.y;
                    const yPixel = yScale.getPixelForValue(indicator.threshold);
                    const ctx2 = chart.ctx;
                    ctx2.save();
                    ctx2.beginPath();
                    ctx2.setLineDash([6, 4]);
                    ctx2.strokeStyle = 'rgba(251, 191, 36, 0.5)';
                    ctx2.lineWidth = 1;
                    ctx2.moveTo(chart.chartArea.left, yPixel);
                    ctx2.lineTo(chart.chartArea.right, yPixel);
                    ctx2.stroke();
                    ctx2.restore();
                }
            });
        }

        new Chart(ctx, {
            type: isBar ? 'bar' : 'line',
            data: { labels, datasets: [dataset] },
            plugins,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: {
                        grid: { color: 'rgba(148, 163, 184, 0.06)' },
                        ticks: {
                            maxRotation: 45,
                            font: { size: 10 },
                            maxTicksLimit: 10,
                        }
                    },
                    y: {
                        grid: { color: 'rgba(148, 163, 184, 0.06)' },
                        ticks: {
                            font: { size: 10 },
                            callback: function(value) {
                                const suffix = getUnitSuffix(indicator.unit);
                                const prefix = getUnitPrefix(indicator.unit);
                                if (indicator.unit === 'Index') return value.toLocaleString();
                                return prefix + value + suffix;
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const prefix = getUnitPrefix(indicator.unit);
                                const suffix = getUnitSuffix(indicator.unit);
                                return `${indicator.name}: ${prefix}${formatValue(context.raw, indicator.unit)}${suffix}`;
                            }
                        }
                    }
                }
            }
        });

        // Update value display
        const valEl = document.getElementById('val-' + key);
        if (valEl && indicator.latest_value !== null && indicator.latest_value !== undefined) {
            const dir = changeDirection(indicator.latest_value, indicator.prev_value, key);
            const prefix = getUnitPrefix(indicator.unit);
            const suffix = getUnitSuffix(indicator.unit);
            const pct = changePercent(indicator.latest_value, indicator.prev_value);
            valEl.innerHTML = `
                <div class="value-number">${prefix}${formatValue(indicator.latest_value, indicator.unit)}${suffix}</div>
                <div class="value-change change-${dir}">${changeArrow(dir)} ${pct}</div>
            `;
        }
    }

    // ---- Tab Navigation ----
    function setupTabs() {
        const tabs = document.querySelectorAll('.nav-tab');
        const sections = document.querySelectorAll('.section');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                const section = tab.dataset.section;
                sections.forEach(s => {
                    if (section === 'all') {
                        s.classList.remove('hidden');
                    } else {
                        const cat = s.dataset.category;
                        if (cat === section) {
                            s.classList.remove('hidden');
                        } else {
                            s.classList.add('hidden');
                        }
                    }
                });
            });
        });
    }

    // ---- Main Init ----
    async function init() {
        try {
            const response = await fetch('data/data.json');
            const data = await response.json();
            const indicators = data.indicators;

            // Update timestamp
            document.getElementById('lastUpdated').textContent = 'Updated: ' + data.last_updated;

            // Build scorecards
            buildScorecards(indicators);

            // Render all charts
            Object.keys(indicators).forEach(key => {
                renderChart(key, indicators[key]);
            });

            // Setup tab navigation
            setupTabs();

        } catch (error) {
            console.error('Failed to load dashboard data:', error);
            document.getElementById('lastUpdated').textContent = 'Error loading data';
        }
    }

    // Run
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
