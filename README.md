# EquiScope — Market-Wide Stock Screener & Valuation Calculator

Screen and calculate fundamentals across **13,108 primary stock listings** — **India (NSE & BSE: 5,461)** and **US (NYSE, NASDAQ, AMEX & OTC: 7,647)** — from penny stocks to multibaggers.

Zero third-party dependencies. Runs as:
- **Static GitHub Pages Web App** (`docs/index.html`) — self-contained single HTML file with all 13,108 stocks embedded (gzipped + base64). Works completely offline, no backend required.
- **Unified Python Tool** (`equiscope.py`) — live data refresh, FX normalization, CLI formula queries, SQL queries, single-file bundler, and local web server.

## Snapshot Summary (Dec 28, 2026)

| Market | Unique Stocks | ROCE | ROIC | P/E | Penny Stocks | 3x+ Multibaggers (3Y/5Y) | `ROCE ≥ 30 & 0 < PE < 15` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Combined (India + US)** | **13,108** | 8,738 | 9,259 | 6,563 | 5,083 | 1,697 | **201** |
| India (NSE & BSE) | 5,461 | 4,165 | 4,106 | 3,626 | 1,265 (≤ ₹20) | 977 | 108 |
| US (NYSE, NASDAQ, AMEX, OTC) | 7,647 | 4,573 | 5,153 | 2,937 | 3,818 (≤ $5) | 720 | 93 |

*USD/INR normalization rate:* `93.48` (fetched live from `FX_IDC:USDINR` during refresh).

## Features

- **Formula & Natural-Language Query Bar** — Type `ROCE >= 30 AND PE > 0 AND PE < 15`, `(ROCE + ROE) / 2 > 25`, or plain English like `ROC 30 and PE below 15` or `market == "india" AND penny stocks`.
- **Zero-Network Instant Market Switching** — Switch between **All Markets (13,108)**, **India (5,461)**, and **US (7,647)** instantaneously in memory. Native `₹` / `$` display with USD-normalized Market Cap sorting in combined mode.
- **10 One-Click Presets** — `ROC ≥ 30 & PE < 15`, `All Stocks`, `Multibaggers (3x+)`, `Penny Value`, `Magic Formula`, `Graham Bargains`, `Quality Compounders`, `Cash-Rich Gems`, `High Dividend`, and `52W Pullbacks`, plus custom saved screens.
- **Custom Formula Columns** — Calculate arbitrary metrics live across all 13,108 stocks (e.g., `ROCE / PE`, `marketCap / revenue`, `earningsYield + revGrowth`).
- **Interactive Scatter Plot & Deep-Dive Calculator Drawer** — Plot `ROCE %` vs `P/E` with a sweet-spot quadrant and collision-free labels; click any stock to inspect all ratios, Piotroski/Altman/Beneish scores, and an interactive **Target Price / Multiple / CAGR / Margin of Safety** calculator.
- **Client-Side CSV Export, Watchlist & Dark Mode** — Works both on GitHub Pages and locally.

## Quick Start

```bash
# Run the unified web app locally (serves on http://127.0.0.1:8080)
python3 equiscope.py

# Refresh live India & US data, update SQLite DB, and rebuild docs/index.html
python3 equiscope.py refresh --market all

# Rebuild the standalone single-file HTML bundle only
python3 equiscope.py build

# Screen directly from the terminal
python3 equiscope.py query "ROCE >= 30 AND PE > 0 AND PE < 15" --top 20
python3 equiscope.py query --preset penny_value --market india --export penny_india.csv
python3 equiscope.py query --preset multibaggers --market all --top 25

# Run SQL directly against data/stocks.db (after combine/refresh)
python3 equiscope.py sql "SELECT symbol, market, roce, pe, score FROM all_stocks WHERE roce >= 30 AND pe > 0 AND pe < 15 ORDER BY score DESC LIMIT 15"
```

## Deploy to GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages → Build and deployment**.
3. Under **Source**, choose **Deploy from a branch**, pick branch `main` and folder `/docs`, and click **Save**.
4. Your live web app serves directly from `docs/index.html` — and `.github/workflows/update-data.yml` automatically refreshes market data on weekdays (or on demand via **Actions → Run workflow**).

## Repository Layout

- `equiscope.py` — Unified all-in-one CLI, live fetcher, FX normalizer, SQLite builder, HTML bundler, and HTTP server.
- `web/` — Frontend source (`index.html`, `styles.css`, `app.js`).
- `docs/index.html` — Self-contained GitHub Pages web app (all 13,108 stocks embedded).
- `data/all_stocks.json.gz` & `data/*_meta.json` — Compressed snapshot and metadata.
- `.github/workflows/update-data.yml` — Automated weekday data refresh workflow.

## Methodology & Caveats

- **ROCE %** = `EBIT_TTM / (Total Assets − Total Current Liabilities) × 100` (annual FY fallback; denominator outliers > ±1000% omitted).
- **ROIC %** and **ROE %** come directly from TradingView fundamentals. For banks & NBFCs, prioritize ROE, ROA, and P/B.
- **Composite Score (0–100)** weights Capital Efficiency (30%), Valuation (25%), Financial Health (20%), and Growth & Margins (25%).
- **Disclaimer**: Extreme ROCE or ultra-low P/E values (common in penny stocks or cyclical peaks) can reflect one-time gains or thin equity bases. Always verify filings and liquidity. Research and education only — not financial advice.
