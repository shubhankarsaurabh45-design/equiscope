#!/usr/bin/env python3
"""
EquiScope — All-in-One Market-Wide Stock Screener & Valuation Calculator.

Combines India (NSE & BSE) and US (NYSE, NASDAQ, AMEX & OTC) into a single
unified 13,100+ stock tool with:
  - Live data fetching & USD/INR FX normalization (TradingView public scanner)
  - Combined CSV / JSON / Gzipped JSON / Indexed SQLite database
  - Natural-language & formula CLI screener
  - Direct SQL query runner
  - Single-file portable offline HTML builder (dist/equiscope.html)
  - Built-in threaded local web server

Usage:
    python3 equiscope.py                                 # Serve unified web app on :8080
    python3 equiscope.py serve --port 8080               # Same, explicit port
    python3 equiscope.py refresh [--market all]          # Re-fetch live data & rebuild bundle
    python3 equiscope.py combine                         # Rebuild combined DB from cached JSON
    python3 equiscope.py build                           # Build single-file dist/equiscope.html
    python3 equiscope.py query "ROCE >= 30 AND PE < 15"  # Screen across all 13,100+ stocks
    python3 equiscope.py query --preset multibaggers --market all --top 25
    python3 equiscope.py sql "SELECT symbol, market, roce, pe FROM all_stocks WHERE roce>=30 AND pe>0 AND pe<15 LIMIT 20"
"""

from __future__ import annotations

import argparse
import ast
import base64
import csv
import datetime as dt
import gzip
import json
import math
import mimetypes
import operator
import re
import sqlite3
import sys
import threading
import urllib.error
import urllib.parse
import urllib.request
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent
DATA_DIR = ROOT_DIR / "data"
WEB_DIR = ROOT_DIR / "web"
DIST_DIR = ROOT_DIR / "dist"
DB_PATH = DATA_DIR / "stocks.db"

REFRESH_LOCK = threading.Lock()

TV_COLUMNS = [
    "name",
    "description",
    "exchange",
    "sector",
    "industry",
    "currency",
    "close",
    "change",
    "volume",
    "average_volume_30d_calc",
    "relative_volume_10d_calc",
    "market_cap_basic",
    "enterprise_value_fq",
    "enterprise_value_ebitda_ttm",
    "price_earnings_ttm",
    "price_earnings_growth_ttm",
    "price_book_fq",
    "price_sales_current",
    "price_free_cash_flow_ttm",
    "earnings_per_share_basic_ttm",
    "book_value_per_share_fq",
    "return_on_invested_capital",
    "return_on_invested_capital_fy",
    "return_on_equity",
    "return_on_equity_fy",
    "return_on_assets",
    "ebit_ttm",
    "ebit_fy",
    "ebitda_ttm",
    "net_income_ttm",
    "total_revenue_ttm",
    "free_cash_flow_ttm",
    "free_cash_flow_fy",
    "total_assets_fq",
    "total_assets_fy",
    "total_current_liabilities_fq",
    "total_current_liabilities_fy",
    "total_current_assets_fq",
    "total_debt_fq",
    "total_debt_fy",
    "cash_n_short_term_invest_fq",
    "total_equity_fq",
    "total_equity_fy",
    "debt_to_equity",
    "current_ratio",
    "quick_ratio",
    "operating_margin_ttm",
    "net_margin",
    "gross_margin",
    "ebitda_margin_ttm",
    "total_revenue_yoy_growth_ttm",
    "earnings_per_share_diluted_yoy_growth_ttm",
    "net_income_yoy_growth_ttm",
    "dividends_yield_current",
    "dividend_payout_ratio_ttm",
    "price_52_week_high",
    "price_52_week_low",
    "SMA50",
    "SMA200",
    "RSI",
    "beta_1_year",
    "Perf.1M",
    "Perf.3M",
    "Perf.6M",
    "Perf.YTD",
    "Perf.1Y",
    "Perf.3Y",
    "Perf.5Y",
    "Perf.All",
    "Recommend.All",
    "total_shares_outstanding_fundamental",
    "float_shares_outstanding",
    "number_of_employees",
    "piotroski_f_score_ttm",
    "piotroski_f_score_fy",
    "altman_z_score_ttm",
    "beneish_m_score_ttm",
    "is_primary",
]

OUTPUT_FIELDS = [
    "symbol",
    "market",
    "ticker",
    "name",
    "exchange",
    "sector",
    "industry",
    "currency",
    "price",
    "priceUsd",
    "changePct",
    "volume",
    "avgVolume30d",
    "relVolume",
    "marketCap",
    "marketCapRaw",
    "mcapUsdM",
    "enterpriseValue",
    "tier",
    "isPenny",
    "multibaggerTag",
    "roce",
    "roceBasis",
    "roic",
    "roicFy",
    "roe",
    "roeFy",
    "roa",
    "pe",
    "pb",
    "ps",
    "peg",
    "evEbitda",
    "evEbit",
    "pFcf",
    "earningsYield",
    "fcfYield",
    "eps",
    "bvps",
    "grahamNumber",
    "grahamUpside",
    "revenue",
    "ebit",
    "ebitda",
    "netIncome",
    "fcf",
    "totalAssets",
    "totalEquity",
    "totalDebt",
    "cash",
    "netDebt",
    "netCashPctMcap",
    "debtToEquity",
    "currentRatio",
    "quickRatio",
    "grossMargin",
    "opMargin",
    "ebitdaMargin",
    "netMargin",
    "revGrowth",
    "epsGrowth",
    "niGrowth",
    "divYield",
    "payoutRatio",
    "high52w",
    "low52w",
    "pctFrom52h",
    "pctFrom52l",
    "sma50",
    "sma200",
    "pctVsSma200",
    "rsi",
    "beta",
    "perf1m",
    "perf3m",
    "perf6m",
    "perfYtd",
    "perf1y",
    "perf3y",
    "perf5y",
    "perfAll",
    "analystRec",
    "sharesOut",
    "floatPct",
    "employees",
    "piotroski",
    "altmanZ",
    "beneishM",
    "score",
    "isFinancial",
]

FIELD_ALIASES = {
    "roc": "roce", "roce": "roce", "roic": "roic", "roe": "roe", "roa": "roa",
    "pe": "pe", "p_e": "pe", "pb": "pb", "ps": "ps", "peg": "peg", "pfcf": "pFcf",
    "ev_ebitda": "evEbitda", "evebitda": "evEbitda", "ev_ebit": "evEbit", "evebit": "evEbit",
    "earnings_yield": "earningsYield", "earningsyield": "earningsYield", "ey": "earningsYield",
    "fcf_yield": "fcfYield", "fcfyield": "fcfYield", "eps": "eps", "bvps": "bvps",
    "graham": "grahamNumber", "grahamnumber": "grahamNumber",
    "graham_upside": "grahamUpside", "grahamupside": "grahamUpside",
    "price": "price", "cmp": "price", "priceusd": "priceUsd",
    "mcap": "marketCap", "marketcap": "marketCap", "market_cap": "marketCap",
    "mcapusd": "mcapUsdM", "mcapusdm": "mcapUsdM",
    "ev": "enterpriseValue", "volume": "volume", "avgvol": "avgVolume30d",
    "relvol": "relVolume", "change": "changePct",
    "de": "debtToEquity", "debt_to_equity": "debtToEquity", "debttoequity": "debtToEquity",
    "debt": "totalDebt", "cash": "cash", "net_debt": "netDebt", "netdebt": "netDebt",
    "net_cash_pct": "netCashPctMcap", "netcashpct": "netCashPctMcap", "netcashpctmcap": "netCashPctMcap",
    "cr": "currentRatio", "current_ratio": "currentRatio", "currentratio": "currentRatio",
    "qr": "quickRatio", "quick_ratio": "quickRatio", "quickratio": "quickRatio",
    "gross_margin": "grossMargin", "grossmargin": "grossMargin",
    "op_margin": "opMargin", "opmargin": "opMargin", "operating_margin": "opMargin",
    "ebitda_margin": "ebitdaMargin", "net_margin": "netMargin", "netmargin": "netMargin",
    "rev_growth": "revGrowth", "revgrowth": "revGrowth", "sales_growth": "revGrowth",
    "eps_growth": "epsGrowth", "epsgrowth": "epsGrowth", "ni_growth": "niGrowth",
    "div": "divYield", "div_yield": "divYield", "divyield": "divYield", "payout": "payoutRatio",
    "high52w": "high52w", "low52w": "low52w", "pct_from_52h": "pctFrom52h", "pctfrom52h": "pctFrom52h",
    "pct_from_52l": "pctFrom52l", "sma50": "sma50", "sma200": "sma200", "rsi": "rsi", "beta": "beta",
    "perf1m": "perf1m", "perf3m": "perf3m", "perf6m": "perf6m", "perfytd": "perfYtd",
    "perf1y": "perf1y", "perf3y": "perf3y", "perf5y": "perf5y", "perfall": "perfAll",
    "score": "score", "piotroski": "piotroski", "fscore": "piotroski",
    "altmanz": "altmanZ", "altman_z": "altmanZ", "beneishm": "beneishM",
    "float_pct": "floatPct", "revenue": "revenue", "ebit": "ebit", "ebitda": "ebitda",
    "net_income": "netIncome", "netincome": "netIncome", "fcf": "fcf",
    "assets": "totalAssets", "equity": "totalEquity",
    "sector": "sector", "industry": "industry", "exchange": "exchange",
    "market": "market", "tier": "tier", "ticker": "ticker", "name": "name", "currency": "currency",
}

PRESETS = {
    "roc30_pe15": ("ROCE >= 30 AND PE > 0 AND PE < 15", "score"),
    "multibaggers": ("perf3y >= 200 OR perf5y >= 400", "perf3y"),
    "penny_value": ("isPenny == 1 AND PE > 0 AND PE < 15 AND ROE > 12", "score"),
    "magic": ("ROCE >= 25 AND earningsYield >= 7 AND debtToEquity <= 0.8", "score"),
    "graham": ("grahamUpside >= 35 AND PE > 0 AND PE < 15 AND debtToEquity <= 0.5", "grahamUpside"),
    "compounders": ("ROCE >= 20 AND ROE >= 20 AND debtToEquity <= 0.5 AND revGrowth >= 12", "score"),
    "cash_rich": ("netCashPctMcap >= 15 AND PE > 0 AND PE < 20 AND ROE >= 10", "netCashPctMcap"),
    "dividend": ("divYield >= 3 AND PE > 0 AND PE < 20 AND ROE >= 10", "divYield"),
    "pullbacks": ("pctFrom52h <= -30 AND score >= 60 AND PE > 0", "score"),
}


# ---------------------------------------------------------------------------
# Helpers & FX
# ---------------------------------------------------------------------------

def safe_num(v: Any, digits: int | None = 2) -> float | None:
    if v is None or isinstance(v, bool):
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    if math.isnan(f) or math.isinf(f):
        return None
    return round(f, digits) if digits is not None else f


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def fetch_usd_inr_rate() -> float:
    try:
        payload = {"symbols": {"tickers": ["FX_IDC:USDINR"], "query": {"types": []}}, "columns": ["close"]}
        req = urllib.request.Request(
            "https://scanner.tradingview.com/forex/scan",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "User-Agent": "Mozilla/5.0"},
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        if body.get("data") and body["data"][0]["d"][0]:
            return round(float(body["data"][0]["d"][0]), 4)
    except Exception:
        pass
    # Fallback from existing meta if offline
    meta_path = DATA_DIR / "all_meta.json"
    if meta_path.exists():
        try:
            fx = json.loads(meta_path.read_text(encoding="utf-8")).get("usdInr")
            if fx:
                return float(fx)
        except Exception:
            pass
    return 93.48


def classify_tier(market: str, mcap_scaled: float | None) -> str:
    if mcap_scaled is None or mcap_scaled <= 0:
        return "Unclassified"
    if market == "india":
        if mcap_scaled >= 100000: return "Mega Cap"
        if mcap_scaled >= 20000: return "Large Cap"
        if mcap_scaled >= 5000: return "Mid Cap"
        if mcap_scaled >= 500: return "Small Cap"
        if mcap_scaled >= 100: return "Micro Cap"
        return "Nano Cap"
    if mcap_scaled >= 200000: return "Mega Cap"
    if mcap_scaled >= 10000: return "Large Cap"
    if mcap_scaled >= 2000: return "Mid Cap"
    if mcap_scaled >= 300: return "Small Cap"
    if mcap_scaled >= 50: return "Micro Cap"
    return "Nano Cap"


def multibagger_label(perf3y: float | None, perf5y: float | None) -> str:
    best = max(perf3y if perf3y is not None else -999, perf5y if perf5y is not None else -999)
    if best >= 900: return "10x+"
    if best >= 400: return "5x+"
    if best >= 200: return "3x+"
    if best >= 100: return "2x+"
    return ""


def compute_score(rec: dict[str, Any]) -> float | None:
    roc_val = rec["roce"] if rec["roce"] is not None else rec["roic"]
    roe_val = rec["roe"]
    pe_val = rec["pe"]
    if roc_val is None and roe_val is None and pe_val is None:
        return None
    pts = 0.0
    max_pts = 0.0
    if roc_val is not None:
        pts += clamp(roc_val, 0, 40) / 40.0 * 20.0
        max_pts += 20.0
    if roe_val is not None:
        pts += clamp(roe_val, 0, 35) / 35.0 * 10.0
        max_pts += 10.0
    if pe_val is not None:
        if pe_val > 0:
            pts += clamp(100.0 / pe_val, 0, 12) / 12.0 * 15.0
        max_pts += 15.0
    ev_eb, pb = rec["evEbitda"], rec["pb"]
    if ev_eb is not None and ev_eb > 0:
        pts += (1.0 - clamp((ev_eb - 4.0) / 26.0, 0, 1)) * 10.0
        max_pts += 10.0
    elif pb is not None and pb > 0:
        pts += (1.0 - clamp((pb - 0.8) / 7.2, 0, 1)) * 10.0
        max_pts += 10.0
    de = rec["debtToEquity"]
    if de is not None:
        pts += (1.0 - clamp(de / 2.5, 0, 1)) * 12.0
        max_pts += 12.0
    cr, nc = rec["currentRatio"], rec["netCashPctMcap"]
    if cr is not None:
        pts += clamp(cr, 0, 2.5) / 2.5 * 8.0
        max_pts += 8.0
    elif nc is not None:
        pts += clamp((nc + 20) / 50.0, 0, 1) * 8.0
        max_pts += 8.0
    rg = rec["revGrowth"]
    if rg is not None:
        pts += clamp(rg + 5, 0, 40) / 40.0 * 8.0
        max_pts += 8.0
    eg = rec["epsGrowth"]
    if eg is not None:
        pts += clamp(eg + 5, 0, 45) / 45.0 * 8.0
        max_pts += 8.0
    margin = rec["opMargin"] if rec["opMargin"] is not None else rec["netMargin"]
    if margin is not None:
        pts += clamp(margin, 0, 30) / 30.0 * 9.0
        max_pts += 9.0
    if max_pts < 30:
        return None
    return round(pts / max_pts * 100.0, 1)


def normalize_row(row: dict[str, Any], market: str, usd_inr: float) -> dict[str, Any]:
    col_idx = {c: i for i, c in enumerate(TV_COLUMNS)}
    d = row["d"]
    get = lambda name: d[col_idx[name]]
    scale = 1e7 if market == "india" else 1e6

    def scaled(name: str, digits: int = 2) -> float | None:
        v = safe_num(get(name), None)
        return round(v / scale, digits) if v is not None else None

    symbol = row.get("s") or ""
    ticker = get("name") or symbol.split(":")[-1]
    name = get("description") or ticker
    exchange = get("exchange") or (symbol.split(":")[0] if ":" in symbol else "")
    sector = get("sector") or "Unclassified"
    industry = get("industry") or "Unclassified"
    currency = get("currency") or ("INR" if market == "india" else "USD")
    is_financial = sector == "Finance" and any(
        w in industry for w in ("Bank", "Insurance", "Financial", "Finance")
    )

    price = safe_num(get("close"), 2)
    price_usd = round(price / usd_inr, 3) if (price is not None and market == "india") else price
    mcap_raw = safe_num(get("market_cap_basic"), 0)
    mcap = round(mcap_raw / scale, 2) if mcap_raw is not None else None
    mcap_usd_m = (
        round((mcap_raw / usd_inr) / 1e6, 2)
        if (mcap_raw is not None and market == "india")
        else round(mcap_raw / 1e6, 2) if mcap_raw is not None else None
    )
    ev_raw = safe_num(get("enterprise_value_fq"), 0)
    ev = round(ev_raw / scale, 2) if ev_raw is not None else None

    pe = safe_num(get("price_earnings_ttm"), 2)
    pb = safe_num(get("price_book_fq"), 2)
    ps = safe_num(get("price_sales_current"), 2)
    peg = safe_num(get("price_earnings_growth_ttm"), 2)
    ev_ebitda = safe_num(get("enterprise_value_ebitda_ttm"), 2)
    p_fcf = safe_num(get("price_free_cash_flow_ttm"), 2)
    eps = safe_num(get("earnings_per_share_basic_ttm"), 2)
    bvps = safe_num(get("book_value_per_share_fq"), 2)

    ebit_ttm = safe_num(get("ebit_ttm"), None)
    ebit_fy = safe_num(get("ebit_fy"), None)
    ta_fq = safe_num(get("total_assets_fq"), None)
    ta_fy = safe_num(get("total_assets_fy"), None)
    tcl_fq = safe_num(get("total_current_liabilities_fq"), None)
    tcl_fy = safe_num(get("total_current_liabilities_fy"), None)

    roce = None
    roce_basis = ""
    if ebit_ttm is not None and ta_fq is not None and tcl_fq is not None and (ta_fq - tcl_fq) > 0:
        roce = round(ebit_ttm / (ta_fq - tcl_fq) * 100.0, 2)
        roce_basis = "TTM"
    elif ebit_fy is not None and ta_fy is not None and tcl_fy is not None and (ta_fy - tcl_fy) > 0:
        roce = round(ebit_fy / (ta_fy - tcl_fy) * 100.0, 2)
        roce_basis = "FY"
    if roce is not None and abs(roce) > 1000:
        roce, roce_basis = None, ""

    ebit_used = ebit_ttm if ebit_ttm is not None else ebit_fy
    fcf_raw = safe_num(get("free_cash_flow_ttm"), None) or safe_num(get("free_cash_flow_fy"), None)
    ev_ebit = round(ev_raw / ebit_used, 2) if (ev_raw is not None and ebit_used is not None and ebit_used > 0) else None
    earnings_yield = round(100.0 / pe, 2) if (pe is not None and pe > 0) else None
    fcf_yield = round(fcf_raw / mcap_raw * 100.0, 2) if (fcf_raw is not None and mcap_raw and mcap_raw > 0) else None

    graham_num, graham_upside = None, None
    if eps is not None and eps > 0 and bvps is not None and bvps > 0:
        graham_num = round(math.sqrt(22.5 * eps * bvps), 2)
        if price is not None and price > 0:
            graham_upside = round((graham_num - price) / price * 100.0, 1)

    debt_raw = safe_num(get("total_debt_fq"), None)
    if debt_raw is None:
        debt_raw = safe_num(get("total_debt_fy"), None)
    cash_raw = safe_num(get("cash_n_short_term_invest_fq"), None)
    equity_raw = safe_num(get("total_equity_fq"), None)
    if equity_raw is None:
        equity_raw = safe_num(get("total_equity_fy"), None)
    assets_raw = ta_fq if ta_fq is not None else ta_fy
    net_debt_raw = ((debt_raw or 0.0) - (cash_raw or 0.0)) if (debt_raw is not None or cash_raw is not None) else None
    net_cash_pct = round(-net_debt_raw / mcap_raw * 100.0, 2) if (net_debt_raw is not None and mcap_raw and mcap_raw > 0) else None

    eps_growth = safe_num(get("earnings_per_share_diluted_yoy_growth_ttm"), 2)
    if peg is None and pe is not None and pe > 0 and eps_growth is not None and eps_growth > 0:
        val = pe / eps_growth
        if val <= 500:
            peg = round(val, 2)

    high52, low52 = safe_num(get("price_52_week_high"), 2), safe_num(get("price_52_week_low"), 2)
    sma200 = safe_num(get("SMA200"), 2)
    shares_out = safe_num(get("total_shares_outstanding_fundamental"), 0)
    float_shares = safe_num(get("float_shares_outstanding"), 0)
    piotroski = safe_num(get("piotroski_f_score_ttm"), 0)
    if piotroski is None:
        piotroski = safe_num(get("piotroski_f_score_fy"), 0)

    perf3y = safe_num(get("Perf.3Y"), 1)
    perf5y = safe_num(get("Perf.5Y"), 1)
    is_penny = bool(price is not None and ((market == "india" and price <= 20) or (market == "america" and price <= 5)))

    rec: dict[str, Any] = {
        "symbol": symbol,
        "market": market,
        "ticker": ticker,
        "name": name,
        "exchange": exchange,
        "sector": sector,
        "industry": industry,
        "currency": currency,
        "price": price,
        "priceUsd": price_usd,
        "changePct": safe_num(get("change"), 2),
        "volume": safe_num(get("volume"), 0),
        "avgVolume30d": safe_num(get("average_volume_30d_calc"), 0),
        "relVolume": safe_num(get("relative_volume_10d_calc"), 2),
        "marketCap": mcap,
        "marketCapRaw": mcap_raw,
        "mcapUsdM": mcap_usd_m,
        "enterpriseValue": ev,
        "tier": classify_tier(market, mcap),
        "isPenny": is_penny,
        "multibaggerTag": multibagger_label(perf3y, perf5y),
        "roce": roce,
        "roceBasis": roce_basis,
        "roic": safe_num(get("return_on_invested_capital"), 2),
        "roicFy": safe_num(get("return_on_invested_capital_fy"), 2),
        "roe": safe_num(get("return_on_equity"), 2),
        "roeFy": safe_num(get("return_on_equity_fy"), 2),
        "roa": safe_num(get("return_on_assets"), 2),
        "pe": pe,
        "pb": pb,
        "ps": ps,
        "peg": peg,
        "evEbitda": ev_ebitda,
        "evEbit": ev_ebit,
        "pFcf": p_fcf,
        "earningsYield": earnings_yield,
        "fcfYield": fcf_yield,
        "eps": eps,
        "bvps": bvps,
        "grahamNumber": graham_num,
        "grahamUpside": graham_upside,
        "revenue": scaled("total_revenue_ttm", 2),
        "ebit": round(ebit_used / scale, 2) if ebit_used is not None else None,
        "ebitda": scaled("ebitda_ttm", 2),
        "netIncome": scaled("net_income_ttm", 2),
        "fcf": round(fcf_raw / scale, 2) if fcf_raw is not None else None,
        "totalAssets": round(assets_raw / scale, 2) if assets_raw is not None else None,
        "totalEquity": round(equity_raw / scale, 2) if equity_raw is not None else None,
        "totalDebt": round(debt_raw / scale, 2) if debt_raw is not None else None,
        "cash": round(cash_raw / scale, 2) if cash_raw is not None else None,
        "netDebt": round(net_debt_raw / scale, 2) if net_debt_raw is not None else None,
        "netCashPctMcap": net_cash_pct,
        "debtToEquity": safe_num(get("debt_to_equity"), 2),
        "currentRatio": safe_num(get("current_ratio"), 2),
        "quickRatio": safe_num(get("quick_ratio"), 2),
        "grossMargin": safe_num(get("gross_margin"), 2),
        "opMargin": safe_num(get("operating_margin_ttm"), 2),
        "ebitdaMargin": safe_num(get("ebitda_margin_ttm"), 2),
        "netMargin": safe_num(get("net_margin"), 2),
        "revGrowth": safe_num(get("total_revenue_yoy_growth_ttm"), 2),
        "epsGrowth": eps_growth,
        "niGrowth": safe_num(get("net_income_yoy_growth_ttm"), 2),
        "divYield": safe_num(get("dividends_yield_current"), 2),
        "payoutRatio": safe_num(get("dividend_payout_ratio_ttm"), 1),
        "high52w": high52,
        "low52w": low52,
        "pctFrom52h": round((price - high52) / high52 * 100.0, 1) if (price and high52 and high52 > 0) else None,
        "pctFrom52l": round((price - low52) / low52 * 100.0, 1) if (price and low52 and low52 > 0) else None,
        "sma50": safe_num(get("SMA50"), 2),
        "sma200": sma200,
        "pctVsSma200": round((price - sma200) / sma200 * 100.0, 1) if (price and sma200 and sma200 > 0) else None,
        "rsi": safe_num(get("RSI"), 1),
        "beta": safe_num(get("beta_1_year"), 2),
        "perf1m": safe_num(get("Perf.1M"), 1),
        "perf3m": safe_num(get("Perf.3M"), 1),
        "perf6m": safe_num(get("Perf.6M"), 1),
        "perfYtd": safe_num(get("Perf.YTD"), 1),
        "perf1y": safe_num(get("Perf.1Y"), 1),
        "perf3y": perf3y,
        "perf5y": perf5y,
        "perfAll": safe_num(get("Perf.All"), 1),
        "analystRec": safe_num(get("Recommend.All"), 2),
        "sharesOut": shares_out,
        "floatPct": round(float_shares / shares_out * 100.0, 1) if (shares_out and float_shares and shares_out > 0) else None,
        "employees": safe_num(get("number_of_employees"), 0),
        "piotroski": int(piotroski) if piotroski is not None else None,
        "altmanZ": safe_num(get("altman_z_score_ttm"), 2),
        "beneishM": safe_num(get("beneish_m_score_ttm"), 2),
        "isFinancial": is_financial,
    }
    rec["score"] = compute_score(rec)
    return rec


def fetch_market_raw(market: str, page_size: int = 2000) -> tuple[list[dict[str, Any]], int]:
    url = f"https://scanner.tradingview.com/{market}/scan"
    all_rows: list[dict[str, Any]] = []
    offset = 0
    total_count = 0
    while True:
        payload = {
            "filter": [
                {"left": "type", "operation": "equal", "right": "stock"},
                {"left": "is_primary", "operation": "equal", "right": True},
            ],
            "options": {"lang": "en"},
            "markets": [market],
            "columns": TV_COLUMNS,
            "sort": {"sortBy": "market_cap_basic", "sortOrder": "desc"},
            "range": [offset, offset + page_size],
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (compatible; EquiScope/2.0)"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        if offset == 0:
            total_count = int(body.get("totalCount") or 0)
        batch = body.get("data") or []
        if not batch:
            break
        all_rows.extend(batch)
        offset += len(batch)
        if offset >= total_count or len(batch) < page_size:
            break
    return all_rows, total_count


def dedupe_records(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    prio = {"NSE": 0, "BSE": 1, "NASDAQ": 0, "NYSE": 1, "AMEX": 2, "OTC": 3}
    records.sort(key=lambda r: (r["market"], prio.get(r["exchange"], 9), -(r["marketCap"] or 0)))
    seen: set[tuple[str, str]] = set()
    out: list[dict[str, Any]] = []
    for r in records:
        key = (r["market"], r["ticker"].upper())
        if key in seen:
            continue
        seen.add(key)
        out.append(r)
    out.sort(key=lambda r: -(r["mcapUsdM"] or -1))
    return out


# ---------------------------------------------------------------------------
# Persistence: JSON, GZ, CSV, SQLite & Single-File HTML Bundle
# ---------------------------------------------------------------------------

def build_meta(label: str, key: str, records: list[dict[str, Any]], usd_inr: float, fetched_at: str | None = None) -> dict[str, Any]:
    now_iso = fetched_at or dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
    exchanges: dict[str, int] = {}
    sectors: dict[str, int] = {}
    tiers: dict[str, int] = {}
    markets: dict[str, int] = {}
    stats = {
        "withRoce": 0, "withRoic": 0, "withRoe": 0, "withPe": 0, "withScore": 0,
        "pennyCount": 0, "multibagger3x": 0, "exampleRoc30Pe15": 0, "exampleRoic30Pe15": 0,
    }
    for r in records:
        exchanges[r["exchange"]] = exchanges.get(r["exchange"], 0) + 1
        sectors[r["sector"]] = sectors.get(r["sector"], 0) + 1
        tiers[r["tier"]] = tiers.get(r["tier"], 0) + 1
        markets[r["market"]] = markets.get(r["market"], 0) + 1
        if r["roce"] is not None: stats["withRoce"] += 1
        if r["roic"] is not None: stats["withRoic"] += 1
        if r["roe"] is not None: stats["withRoe"] += 1
        if r["pe"] is not None: stats["withPe"] += 1
        if r["score"] is not None: stats["withScore"] += 1
        if r["isPenny"]: stats["pennyCount"] += 1
        if r["multibaggerTag"] in {"3x+", "5x+", "10x+"}: stats["multibagger3x"] += 1
        if r["roce"] is not None and r["roce"] >= 30 and r["pe"] is not None and 0 < r["pe"] < 15:
            stats["exampleRoc30Pe15"] += 1
        if r["roic"] is not None and r["roic"] >= 30 and r["pe"] is not None and 0 < r["pe"] < 15:
            stats["exampleRoic30Pe15"] += 1
    return {
        "market": key,
        "label": label,
        "usdInr": usd_inr,
        "source": "TradingView Public Market Scanner",
        "fetchedAt": now_iso,
        "count": len(records),
        "markets": markets,
        "exchanges": dict(sorted(exchanges.items(), key=lambda x: -x[1])),
        "sectors": dict(sorted(sectors.items(), key=lambda x: -x[1])),
        "tiers": tiers,
        "stats": stats,
    }


def save_dataset(stem: str, records: list[dict[str, Any]], meta: dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    compact_rows = [[r.get(f) for f in OUTPUT_FIELDS] for r in records]
    payload = {"meta": meta, "fields": OUTPUT_FIELDS, "rows": compact_rows}
    raw_bytes = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    (DATA_DIR / f"{stem}_stocks.json").write_bytes(raw_bytes)
    (DATA_DIR / f"{stem}_stocks.json.gz").write_bytes(gzip.compress(raw_bytes, compresslevel=6))
    (DATA_DIR / f"{stem}_meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    with (DATA_DIR / f"{stem}_stocks.csv").open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=OUTPUT_FIELDS)
        writer.writeheader()
        writer.writerows(records)


def save_sqlite_table(table: str, records: list[dict[str, Any]]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute(f"DROP TABLE IF EXISTS {table}")
    text_cols = {
        "symbol", "market", "ticker", "name", "exchange", "sector",
        "industry", "currency", "tier", "multibaggerTag", "roceBasis",
    }
    int_cols = {"isPenny", "isFinancial", "piotroski"}
    defs = [
        f'"{f}" {"TEXT" if f in text_cols else "INTEGER" if f in int_cols else "REAL"}'
        for f in OUTPUT_FIELDS
    ]
    cur.execute(f"CREATE TABLE {table} ({', '.join(defs)})")
    placeholders = ", ".join(["?"] * len(OUTPUT_FIELDS))
    quoted = ", ".join([f'"{f}"' for f in OUTPUT_FIELDS])
    batch = [
        [1 if isinstance(r.get(f), bool) and r.get(f) else 0 if isinstance(r.get(f), bool) else r.get(f) for f in OUTPUT_FIELDS]
        for r in records
    ]
    cur.executemany(f"INSERT INTO {table} ({quoted}) VALUES ({placeholders})", batch)
    for col in ["market", "ticker", "exchange", "sector", "tier", "roce", "roic", "roe", "pe", "mcapUsdM", "score"]:
        cur.execute(f'CREATE INDEX IF NOT EXISTS "idx_{table}_{col}" ON {table} ("{col}")')
    conn.commit()
    conn.close()


def load_records(stem: str) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    p = DATA_DIR / f"{stem}_stocks.json"
    if not p.exists():
        raise FileNotFoundError(f"{p} not found. Run: python3 equiscope.py refresh")
    data = json.loads(p.read_text(encoding="utf-8"))
    fields = data["fields"]
    return data["meta"], [dict(zip(fields, row)) for row in data["rows"]]


def enrich_existing_record(rec: dict[str, Any], market: str, usd_inr: float) -> dict[str, Any]:
    out = dict(rec)
    out["market"] = market
    price = out.get("price")
    out["priceUsd"] = round(price / usd_inr, 3) if (price is not None and market == "india") else price
    mcap_raw = out.get("marketCapRaw")
    if mcap_raw is None and out.get("marketCap") is not None:
        mcap_raw = out["marketCap"] * (1e7 if market == "india" else 1e6)
    out["marketCapRaw"] = mcap_raw
    out["mcapUsdM"] = (
        round((mcap_raw / usd_inr) / 1e6, 2)
        if (mcap_raw is not None and market == "india")
        else round(mcap_raw / 1e6, 2) if mcap_raw is not None else None
    )
    return {f: out.get(f) for f in OUTPUT_FIELDS}


def combine_cached_markets(usd_inr: float | None = None) -> dict[str, Any]:
    fx = usd_inr or fetch_usd_inr_rate()
    combined: list[dict[str, Any]] = []
    latest_ts = None
    for m, label in (("india", "India (NSE & BSE)"), ("america", "US (NYSE, NASDAQ, AMEX & OTC)")):
        p = DATA_DIR / f"{m}_stocks.json"
        if not p.exists():
            continue
        meta_old, recs = load_records(m)
        latest_ts = latest_ts or meta_old.get("fetchedAt")
        enriched = [enrich_existing_record(r, m, fx) for r in recs]
        enriched = dedupe_records(enriched)
        new_meta = build_meta(label, m, enriched, fx, meta_old.get("fetchedAt"))
        save_dataset(m, enriched, new_meta)
        save_sqlite_table(f"{m}_stocks", enriched)
        combined.extend(enriched)

    combined.sort(key=lambda r: -(r["mcapUsdM"] or -1))
    all_meta = build_meta("All Markets (India & US)", "all", combined, fx, latest_ts)
    save_dataset("all", combined, all_meta)
    save_sqlite_table("all_stocks", combined)
    print(
        f"[combine] Saved {all_meta['count']} combined stocks "
        f"(India={all_meta['markets'].get('india', 0)}, US={all_meta['markets'].get('america', 0)}, "
        f"USD/INR={fx}) | ROCE>=30 & PE<15: {all_meta['stats']['exampleRoc30Pe15']}",
        flush=True,
    )
    return all_meta


def refresh_markets(target: str = "all") -> dict[str, Any]:
    fx = fetch_usd_inr_rate()
    targets = ["india", "america"] if target == "all" else [target]
    now_iso = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
    for m in targets:
        print(f"[{m}] Fetching primary listings from TradingView scanner...", flush=True)
        raw_rows, total = fetch_market_raw(m)
        recs = dedupe_records([normalize_row(r, m, fx) for r in raw_rows])
        label = "India (NSE & BSE)" if m == "india" else "US (NYSE, NASDAQ, AMEX & OTC)"
        meta = build_meta(label, m, recs, fx, now_iso)
        save_dataset(m, recs, meta)
        save_sqlite_table(f"{m}_stocks", recs)
        print(f"[{m}] Saved {meta['count']} unique stocks (reported total={total})", flush=True)
    all_meta = combine_cached_markets(fx)
    build_standalone_html()
    return all_meta


def build_standalone_html() -> Path:
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    gz_path = DATA_DIR / "all_stocks.json.gz"
    if not gz_path.exists():
        combine_cached_markets()

    html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
    css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")
    js = (WEB_DIR / "app.js").read_text(encoding="utf-8")
    b64 = base64.b64encode(gz_path.read_bytes()).decode("ascii")

    # Inline CSS & embedded gzipped base64 dataset so zero server is needed
    html = html.replace('<link rel="stylesheet" href="/styles.css" />', f"<style>\n{css}\n</style>")
    data_tag = (
        f'<script id="equiscope-data-gz" type="application/octet-stream">{b64}</script>\n'
        f"<script>\nwindow.__EQUISCOPE_STANDALONE__ = true;\n{js}\n</script>"
    )
    html = html.replace('<script src="/app.js"></script>', data_tag)

    out_path = DIST_DIR / "equiscope.html"
    out_path.write_text(html, encoding="utf-8")
    size_mb = out_path.stat().st_size / (1024 * 1024)
    print(f"[build] Created standalone offline tool: {out_path} ({size_mb:.2f} MB)", flush=True)
    return out_path


# ---------------------------------------------------------------------------
# CLI Formula Query & SQL Runner
# ---------------------------------------------------------------------------

SAFE_BINOPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}
SAFE_CMPOPS = {ast.Lt: operator.lt, ast.LtE: operator.le, ast.Gt: operator.gt, ast.GtE: operator.ge, ast.Eq: operator.eq, ast.NotEq: operator.ne}


def normalize_query(q: str) -> str:
    s = q.strip()
    s = re.sub(r"\bAND\b", " and ", s, flags=re.I)
    s = re.sub(r"\bOR\b", " or ", s, flags=re.I)
    s = re.sub(r"\bNOT\b", " not ", s, flags=re.I)
    s = re.sub(r"\b(below|under)\b", "<", s, flags=re.I)
    s = re.sub(r"\b(above|over)\b", ">", s, flags=re.I)
    s = re.sub(r"P/E", "PE", s, flags=re.I)
    s = re.sub(r"P/B", "PB", s, flags=re.I)
    s = re.sub(r"P/S", "PS", s, flags=re.I)
    s = re.sub(r"D/E|Debt/Equity", "debtToEquity", s, flags=re.I)
    s = re.sub(r"EV/EBITDA", "evEbitda", s, flags=re.I)
    s = re.sub(r"EV/EBIT", "evEbit", s, flags=re.I)
    s = re.sub(r"\b(roce?|roic|roe|roa|score|revGrowth|epsGrowth|divYield)\s+(-?\d+(?:\.\d+)?)\b", r"\1 >= \2", s, flags=re.I)
    s = re.sub(r"\b(pe|pb|ps|peg|debtToEquity)\s+(\d+(?:\.\d+)?)\b", r"\1 <= \2", s, flags=re.I)
    s = re.sub(r"(?<![<>!=])=(?!=)", "==", s)
    return s


def eval_ast(node: ast.AST, rec: dict[str, Any]) -> Any:
    if isinstance(node, ast.Expression): return eval_ast(node.body, rec)
    if isinstance(node, ast.Constant): return node.value
    if isinstance(node, ast.Name): return rec.get(FIELD_ALIASES.get(node.id.lower(), node.id))
    if isinstance(node, ast.UnaryOp):
        v = eval_ast(node.operand, rec)
        if isinstance(node.op, ast.Not): return not bool(v)
        if v is None: return None
        return -v if isinstance(node.op, ast.USub) else +v
    if isinstance(node, ast.BoolOp):
        return all(bool(eval_ast(v, rec)) for v in node.values) if isinstance(node.op, ast.And) else any(bool(eval_ast(v, rec)) for v in node.values)
    if isinstance(node, ast.BinOp) and type(node.op) in SAFE_BINOPS:
        a, b = eval_ast(node.left, rec), eval_ast(node.right, rec)
        if a is None or b is None or (isinstance(node.op, ast.Div) and b == 0): return None
        return SAFE_BINOPS[type(node.op)](a, b)
    if isinstance(node, ast.Compare):
        left = eval_ast(node.left, rec)
        for op, comp in zip(node.ops, node.comparators):
            right = eval_ast(comp, rec)
            if left is None or right is None: return False
            if type(op) not in SAFE_CMPOPS: raise ValueError(f"Unsupported op: {op}")
            ok = SAFE_CMPOPS[type(op)](left.lower(), right.lower()) if (isinstance(left, str) and isinstance(right, str)) else SAFE_CMPOPS[type(op)](left, right)
            if not ok: return False
            left = right
        return True
    raise ValueError(f"Unsupported expression: {type(node).__name__}")


def run_cli_query(args: argparse.Namespace) -> int:
    stem = args.market
    meta, records = load_records(stem)
    query_str = args.query or ""
    sort_col = FIELD_ALIASES.get(args.sort.lower(), args.sort)
    if args.preset:
        query_str, p_sort = PRESETS[args.preset]
        if args.sort == "score":
            sort_col = p_sort
    if query_str.strip():
        tree = ast.parse(normalize_query(query_str), mode="eval")
        matches = [r for r in records if bool(eval_ast(tree, r))]
    else:
        matches = list(records)
    matches.sort(key=lambda r: (1, 0) if r.get(sort_col) is None else (0, r[sort_col] if args.asc else -r[sort_col] if isinstance(r[sort_col], (int, float)) else r[sort_col]))

    print(f"Market: {meta['label']} | Total: {meta['count']} | Query: {query_str or 'ALL'} | Matches: {len(matches)}")
    print("-" * 124)
    print(f"{'Symbol':<15} {'Mkt':<6} {'Name':<24} {'Price':>10} {'MCap($M)':>10} {'ROCE%':>7} {'ROIC%':>7} {'ROE%':>7} {'PE':>6} {'D/E':>5} {'3Y%':>7} {'Scr':>5}")
    print("-" * 124)
    fnum = lambda v, p=1: f"{v:.{p}f}" if isinstance(v, (int, float)) else "—"
    for r in matches[: args.top]:
        cur = "₹" if r["market"] == "india" else "$"
        print(
            f"{r['symbol']:<15} {r['market'][:5].upper():<6} {r['name'][:23]:<24} "
            f"{cur}{fnum(r['price'], 2):>9} {fnum(r['mcapUsdM'], 0):>10} "
            f"{fnum(r['roce']):>7} {fnum(r['roic']):>7} {fnum(r['roe']):>7} "
            f"{fnum(r['pe']):>6} {fnum(r['debtToEquity'], 2):>5} {fnum(r['perf3y']):>7} {fnum(r['score']):>5}"
        )
    if args.export:
        out_p = Path(args.export)
        if matches:
            with out_p.open("w", newline="", encoding="utf-8") as fh:
                w = csv.DictWriter(fh, fieldnames=OUTPUT_FIELDS)
                w.writeheader()
                w.writerows(matches)
        print(f"\nExported {len(matches)} rows to {out_p}")
    return 0


def run_sql(sql: str) -> int:
    if not DB_PATH.exists():
        combine_cached_markets()
    conn = sqlite3.connect(DB_PATH)
    cur = conn.execute(sql)
    cols = [d[0] for d in (cur.description or [])]
    rows = cur.fetchall()
    conn.close()
    if cols:
        print(" | ".join(cols))
        print("-" * max(40, len(cols) * 14))
    for row in rows:
        print(" | ".join("—" if v is None else str(v) for v in row))
    print(f"\n({len(rows)} rows)")
    return 0


# ---------------------------------------------------------------------------
# Unified Threaded HTTP Server
# ---------------------------------------------------------------------------

class EquiScopeHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:  # noqa: A002
        sys.stdout.write(f"[equiscope] {self.address_string()} - {fmt % args}\n")
        sys.stdout.flush()

    def _send_json(self, obj: dict, status: int = 200) -> None:
        raw = json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        if "gzip" in self.headers.get("Accept-Encoding", ""):
            raw = gzip.compress(raw, compresslevel=5)
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_file(self, path: Path, content_type: str | None = None, as_attachment: str | None = None, pre_gzip: Path | None = None) -> None:
        if not path.exists() or not path.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return
        accept_gz = "gzip" in self.headers.get("Accept-Encoding", "")
        if pre_gzip and pre_gzip.exists() and accept_gz:
            data = pre_gzip.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", content_type or "application/json; charset=utf-8")
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Cache-Control", "no-cache")
            if as_attachment:
                self.send_header("Content-Disposition", f'attachment; filename="{as_attachment}"')
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        data = path.read_bytes()
        ctype = content_type or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        if ctype.startswith(("text/", "application/javascript", "application/json")):
            ctype = f"{ctype}; charset=utf-8"
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-cache")
        if as_attachment:
            self.send_header("Content-Disposition", f'attachment; filename="{as_attachment}"')
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        if path == "/favicon.ico":
            self.send_response(HTTPStatus.NO_CONTENT)
            self.end_headers()
            return
        if path == "/health":
            self._send_json({"ok": True})
            return
        if path == "/api/meta":
            metas = {}
            for k in ("all", "india", "america"):
                mp = DATA_DIR / f"{k}_meta.json"
                if mp.exists():
                    metas[k] = json.loads(mp.read_text(encoding="utf-8"))
            self._send_json({"markets": metas})
            return
        if path in ("/api/all", "/api/stocks"):
            m = (qs.get("market", ["all"])[0] or "all").lower()
            if m not in ("all", "india", "america"):
                self._send_json({"error": "Invalid market"}, status=400)
                return
            self._send_file(DATA_DIR / f"{m}_stocks.json", "application/json; charset=utf-8", pre_gzip=DATA_DIR / f"{m}_stocks.json.gz")
            return
        if path == "/api/download":
            m = (qs.get("market", ["all"])[0] or "all").lower()
            fmt = (qs.get("format", ["csv"])[0] or "csv").lower()
            if fmt == "html":
                out = DIST_DIR / "equiscope.html"
                if not out.exists():
                    build_standalone_html()
                self._send_file(out, "text/html", as_attachment="equiscope_offline.html")
            elif fmt == "sqlite":
                self._send_file(DB_PATH, "application/x-sqlite3", as_attachment="equiscope_stocks.db")
            elif fmt == "json" and m in ("all", "india", "america"):
                self._send_file(DATA_DIR / f"{m}_stocks.json", "application/json", as_attachment=f"equiscope_{m}_stocks.json")
            elif fmt == "csv" and m in ("all", "india", "america"):
                self._send_file(DATA_DIR / f"{m}_stocks.csv", "text/csv", as_attachment=f"equiscope_{m}_stocks.csv")
            else:
                self.send_error(HTTPStatus.BAD_REQUEST, "Unsupported download")
            return

        rel = "index.html" if path in ("/", "/index.html") else path.lstrip("/")
        target = (WEB_DIR / rel).resolve()
        if not str(target).startswith(str(WEB_DIR.resolve())) or not target.exists():
            target = WEB_DIR / "index.html"
        self._send_file(target)

    def do_POST(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(parsed.query)
        if parsed.path == "/api/refresh":
            m = (qs.get("market", ["all"])[0] or "all").lower()
            if m not in ("all", "india", "america"):
                self._send_json({"error": "Invalid market"}, status=400)
                return
            if not REFRESH_LOCK.acquire(blocking=False):
                self._send_json({"error": "Refresh already running"}, status=409)
                return
            try:
                meta = refresh_markets(m)
                self._send_json({"ok": True, "meta": meta})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=500)
            finally:
                REFRESH_LOCK.release()
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Not found")


def serve(host: str, port: int) -> int:
    if not (DATA_DIR / "all_stocks.json.gz").exists():
        combine_cached_markets()
    httpd = ThreadingHTTPServer((host, port), EquiScopeHandler)
    print(f"EquiScope unified server listening on http://{host}:{port}", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.", flush=True)
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="EquiScope unified stock screener & valuation tool.")
    sub = parser.add_subparsers(dest="cmd")

    p_srv = sub.add_parser("serve", help="Run the unified local web server (default)")
    p_srv.add_argument("--host", default="127.0.0.1")
    p_srv.add_argument("--port", type=int, default=8080)

    p_ref = sub.add_parser("refresh", help="Fetch live India & US data, combine, and rebuild offline HTML")
    p_ref.add_argument("--market", choices=["all", "india", "america"], default="all")

    sub.add_parser("combine", help="Combine cached India & US JSON datasets into unified all_stocks + SQLite")
    sub.add_parser("build", help="Compile portable single-file offline dist/equiscope.html")

    p_q = sub.add_parser("query", help="Run formula query across combined or single market")
    p_q.add_argument("query", nargs="?", default="")
    p_q.add_argument("--market", choices=["all", "india", "america"], default="all")
    p_q.add_argument("--preset", choices=sorted(PRESETS.keys()))
    p_q.add_argument("--sort", default="score")
    p_q.add_argument("--asc", action="store_true")
    p_q.add_argument("--top", type=int, default=25)
    p_q.add_argument("--export")

    p_sql = sub.add_parser("sql", help="Run SQL directly against data/stocks.db")
    p_sql.add_argument("sql")

    args = parser.parse_args()
    cmd = args.cmd or "serve"
    if cmd == "serve":
        return serve(getattr(args, "host", "127.0.0.1"), getattr(args, "port", 8080))
    if cmd == "refresh":
        refresh_markets(args.market)
        return 0
    if cmd == "combine":
        combine_cached_markets()
        return 0
    if cmd == "build":
        build_standalone_html()
        return 0
    if cmd == "query":
        return run_cli_query(args)
    if cmd == "sql":
        return run_sql(args.sql)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
