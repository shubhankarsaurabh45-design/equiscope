/* EquiScope — Unified Market-Wide Stock Screener & Valuation Calculator (All Markets: India + US) */
(() => {
  "use strict";

  const IS_STANDALONE = Boolean(window.__EQUISCOPE_STANDALONE__);

  const FIELD_ALIASES = {
    roc: "roce", roce: "roce", roic: "roic", roicfy: "roicFy",
    roe: "roe", roefy: "roeFy", roa: "roa",
    pe: "pe", p_e: "pe", pb: "pb", ps: "ps", peg: "peg", pfcf: "pFcf",
    ev_ebitda: "evEbitda", evebitda: "evEbitda", ev_ebit: "evEbit", evebit: "evEbit",
    earnings_yield: "earningsYield", earningsyield: "earningsYield", ey: "earningsYield",
    fcf_yield: "fcfYield", fcfyield: "fcfYield", eps: "eps", bvps: "bvps",
    graham: "grahamNumber", grahamnumber: "grahamNumber", graham_number: "grahamNumber",
    graham_upside: "grahamUpside", grahamupside: "grahamUpside",
    price: "price", cmp: "price", priceusd: "priceUsd",
    mcap: "marketCap", marketcap: "marketCap", market_cap: "marketCap",
    mcapusd: "mcapUsdM", mcapusdm: "mcapUsdM",
    ev: "enterpriseValue", enterprisevalue: "enterpriseValue",
    volume: "volume", avgvol: "avgVolume30d", avgvolume30d: "avgVolume30d",
    relvol: "relVolume", relvolume: "relVolume", change: "changePct", changepct: "changePct",
    de: "debtToEquity", debt_to_equity: "debtToEquity", debttoequity: "debtToEquity",
    debt: "totalDebt", totaldebt: "totalDebt", cash: "cash",
    net_debt: "netDebt", netdebt: "netDebt",
    net_cash_pct: "netCashPctMcap", netcashpct: "netCashPctMcap", netcashpctmcap: "netCashPctMcap",
    cr: "currentRatio", current_ratio: "currentRatio", currentratio: "currentRatio",
    qr: "quickRatio", quick_ratio: "quickRatio", quickratio: "quickRatio",
    gross_margin: "grossMargin", grossmargin: "grossMargin",
    op_margin: "opMargin", opmargin: "opMargin", operating_margin: "opMargin",
    ebitda_margin: "ebitdaMargin", ebitdamargin: "ebitdaMargin",
    net_margin: "netMargin", netmargin: "netMargin",
    rev_growth: "revGrowth", revgrowth: "revGrowth", sales_growth: "revGrowth", salesgrowth: "revGrowth",
    eps_growth: "epsGrowth", epsgrowth: "epsGrowth", ni_growth: "niGrowth", nigrowth: "niGrowth", profit_growth: "niGrowth",
    div: "divYield", div_yield: "divYield", divyield: "divYield", dividend: "divYield",
    payout: "payoutRatio", payoutratio: "payoutRatio",
    high52w: "high52w", low52w: "low52w", pct_from_52h: "pctFrom52h", pctfrom52h: "pctFrom52h",
    pct_from_52l: "pctFrom52l", pctfrom52l: "pctFrom52l",
    sma50: "sma50", sma200: "sma200", pctvssma200: "pctVsSma200",
    rsi: "rsi", beta: "beta",
    perf1m: "perf1m", perf3m: "perf3m", perf6m: "perf6m", perfytd: "perfYtd",
    perf1y: "perf1y", perf3y: "perf3y", perf5y: "perf5y", perfall: "perfAll",
    score: "score", piotroski: "piotroski", fscore: "piotroski",
    altmanz: "altmanZ", altman_z: "altmanZ", beneishm: "beneishM", beneish_m: "beneishM",
    float_pct: "floatPct", floatpct: "floatPct",
    revenue: "revenue", ebit: "ebit", ebitda: "ebitda",
    net_income: "netIncome", netincome: "netIncome", fcf: "fcf",
    assets: "totalAssets", totalassets: "totalAssets", equity: "totalEquity", totalequity: "totalEquity",
    analystrec: "analystRec", sector: "sector", industry: "industry",
    exchange: "exchange", market: "market", ispenny: "isPenny",
    tier: "tier", ticker: "ticker", name: "name", currency: "currency",
  };

  const QUICK_VARS = [
    ["ROCE", "ROCE %"], ["ROIC", "ROIC %"], ["ROE", "ROE %"], ["PE", "P/E"],
    ["PB", "P/B"], ["PEG", "PEG"], ["EV_EBITDA", "EV/EBITDA"], ["EarningsYield", "Earn Yld%"],
    ["FCFYield", "FCF Yld%"], ["GrahamUpside", "Graham Up%"], ["Price", "Price"],
    ["MCapUsdM", "MCap ($M)"], ["DebtToEquity", "D/E"], ["CurrentRatio", "Curr Ratio"],
    ["NetCashPct", "NetCash%"], ["OpMargin", "Op Mgn%"], ["NetMargin", "Net Mgn%"],
    ["RevGrowth", "Rev Gr%"], ["EPSGrowth", "EPS Gr%"], ["DivYield", "Div Yld%"],
    ["PerfYTD", "YTD%"], ["Perf3Y", "3Y Ret%"], ["Perf5Y", "5Y Ret%"],
    ["PctFrom52H", "vs 52W Hi%"], ["RSI", "RSI"], ["Piotroski", "F-Score"],
    ["AltmanZ", "Altman Z"], ["Score", "Score"], ["market", "india/america"],
  ];

  const BUILTIN_PRESETS = [
    { id: "roc30_pe15", label: "ROC ≥ 30 & PE < 15", query: "ROCE >= 30 AND PE > 0 AND PE < 15", sort: "score", dir: "desc" },
    { id: "all", label: "All Stocks", query: "", sort: "marketCap", dir: "desc" },
    { id: "multibaggers", label: "Multibaggers (3x+)", query: "perf3y >= 200 OR perf5y >= 400", sort: "perf3y", dir: "desc" },
    { id: "penny_value", label: "Penny Value", query: "isPenny == true AND PE > 0 AND PE < 15 AND ROE > 12", sort: "score", dir: "desc" },
    { id: "magic", label: "Magic Formula", query: "ROCE >= 25 AND earningsYield >= 7 AND debtToEquity <= 0.8", sort: "score", dir: "desc" },
    { id: "graham", label: "Graham Bargains", query: "grahamUpside >= 35 AND PE > 0 AND PE < 15 AND debtToEquity <= 0.5", sort: "grahamUpside", dir: "desc" },
    { id: "compounders", label: "Quality Compounders", query: "ROCE >= 20 AND ROE >= 20 AND debtToEquity <= 0.5 AND revGrowth >= 12", sort: "score", dir: "desc" },
    { id: "cash_rich", label: "Cash-Rich Gems", query: "netCashPctMcap >= 15 AND PE > 0 AND PE < 20 AND ROE >= 10", sort: "netCashPctMcap", dir: "desc" },
    { id: "dividend", label: "High Dividend", query: "divYield >= 3 AND PE > 0 AND PE < 20 AND ROE >= 10", sort: "divYield", dir: "desc" },
    { id: "pullbacks", label: "52W Pullbacks", query: "pctFrom52h <= -30 AND score >= 60 AND PE > 0", sort: "score", dir: "desc" },
  ];

  const COLUMNS = [
    { key: "company", label: "Company", left: true, always: true },
    { key: "price", label: "Price", fmt: "price", def: true },
    { key: "changePct", label: "1D%", fmt: "pctColor", def: false },
    { key: "marketCap", label: "MCap", fmt: "mcap", def: true },
    { key: "roce", label: "ROCE%", fmt: "roceBar", def: true },
    { key: "roic", label: "ROIC%", fmt: "pct1", def: true },
    { key: "roe", label: "ROE%", fmt: "pct1", def: true },
    { key: "pe", label: "P/E", fmt: "num1", def: true },
    { key: "pb", label: "P/B", fmt: "num2", def: false },
    { key: "evEbitda", label: "EV/EBITDA", fmt: "num1", def: false },
    { key: "peg", label: "PEG", fmt: "num2", def: false },
    { key: "earningsYield", label: "Earn Yld%", fmt: "pct1", def: false },
    { key: "fcfYield", label: "FCF Yld%", fmt: "pct1", def: false },
    { key: "grahamUpside", label: "Graham%", fmt: "pctColor", def: true },
    { key: "debtToEquity", label: "D/E", fmt: "num2", def: true },
    { key: "currentRatio", label: "Curr R", fmt: "num2", def: false },
    { key: "netCashPctMcap", label: "NetCash%", fmt: "pctColor", def: false },
    { key: "opMargin", label: "Op Mgn%", fmt: "pct1", def: false },
    { key: "netMargin", label: "Net Mgn%", fmt: "pct1", def: false },
    { key: "revGrowth", label: "Rev%", fmt: "pctColor", def: true },
    { key: "epsGrowth", label: "EPS Gr%", fmt: "pctColor", def: false },
    { key: "divYield", label: "Div%", fmt: "pct2", def: false },
    { key: "pctFrom52h", label: "vs 52W H", fmt: "pctColor", def: false },
    { key: "perfYtd", label: "YTD%", fmt: "pctColor", def: false },
    { key: "perf3y", label: "3Y%", fmt: "pctColor", def: true },
    { key: "perf5y", label: "5Y%", fmt: "pctColor", def: false },
    { key: "rsi", label: "RSI", fmt: "num1", def: false },
    { key: "piotroski", label: "F-Score", fmt: "int", def: false },
    { key: "altmanZ", label: "Altman Z", fmt: "num2", def: false },
    { key: "score", label: "Score", fmt: "score", def: true },
  ];

  const ADV_FIELDS = [
    { key: "roce", label: "ROCE %" },
    { key: "roic", label: "ROIC %" },
    { key: "roe", label: "ROE %" },
    { key: "pe", label: "P/E Ratio" },
    { key: "pb", label: "P/B Ratio" },
    { key: "price", label: "Share Price (native)" },
    { key: "mcapUsdM", label: "Mkt Cap ($M USD)" },
    { key: "debtToEquity", label: "Debt / Equity" },
    { key: "revGrowth", label: "Rev Growth %" },
    { key: "epsGrowth", label: "EPS Growth %" },
    { key: "opMargin", label: "Op Margin %" },
    { key: "divYield", label: "Div Yield %" },
    { key: "perf3y", label: "3Y Return %" },
    { key: "grahamUpside", label: "Graham Upside %" },
    { key: "score", label: "Composite Score" },
    { key: "pctFrom52h", label: "vs 52W High %" },
  ];

  const CHART_AXES = [
    ["pe", "P/E Ratio"], ["roce", "ROCE %"], ["roic", "ROIC %"], ["roe", "ROE %"],
    ["pb", "P/B Ratio"], ["evEbitda", "EV / EBITDA"], ["earningsYield", "Earnings Yield %"],
    ["debtToEquity", "Debt / Equity"], ["revGrowth", "Revenue Growth %"], ["opMargin", "Operating Margin %"],
    ["perf3y", "3Y Return %"], ["perf5y", "5Y Return %"], ["score", "Composite Score"],
    ["grahamUpside", "Graham Upside %"], ["divYield", "Dividend Yield %"], ["pctFrom52h", "% from 52W High"],
  ];

  const state = {
    market: "all",       // "all" | "india" | "america"
    allRows: [],         // Single unified dataset (13,108 stocks)
    rows: [],            // Active slice for selected market
    meta: null,          // Combined metadata
    fields: [],
    query: "ROCE >= 30 AND PE > 0 AND PE < 15",
    activePreset: "roc30_pe15",
    sortKey: "score",
    sortDir: "desc",
    page: 1,
    pageSize: 50,
    view: "table",
    watchlistOnly: false,
    watchlist: new Set(loadJson("equiscope_watchlist", [])),
    savedScreens: loadJson("equiscope_saved_screens", []),
    visibleCols: new Set(loadJson("equiscope_cols", COLUMNS.filter((c) => c.def).map((c) => c.key))),
    customCols: loadJson("equiscope_custom_cols", []),
    advRanges: {},
    flags: { excludeFin: false, posPe: false, hasRoce: false, liquid: false },
    filtered: [],
    compiledQuery: null,
    activeStock: null,
    chartPoints: [],
    loadFailed: false,
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  // --- Safe Expression Tokenizer & Recursive-Descent Parser ---
  function normalizeNaturalQuery(raw) {
    let s = raw.trim();
    if (!s) return "";
    s = s.replace(/^(show|find|list|filter|screen|search|get|shortlist)\s+(me\s+)?(all\s+)?(stocks?|companies?)\s+(with|where|having|that have)?\s*/i, "");
    s = s.replace(/^penny\s+stocks?\s*/i, "isPenny == true ");
    s = s.replace(/\bP\/E\b/gi, "PE").replace(/\bP\/B\b/gi, "PB").replace(/\bP\/S\b/gi, "PS")
      .replace(/\bP\/FCF\b/gi, "pFcf").replace(/\bD\/E\b/gi, "debtToEquity")
      .replace(/\bDebt\/Equity\b/gi, "debtToEquity").replace(/\bEV\/EBITDA\b/gi, "evEbitda")
      .replace(/\bEV\/EBIT\b/gi, "evEbit").replace(/\bmarket\s+cap\b/gi, "mcapUsdM")
      .replace(/\bdividend\s+yield\b/gi, "divYield").replace(/\bcurrent\s+ratio\b/gi, "currentRatio")
      .replace(/\brev(?:enue)?\s+growth\b/gi, "revGrowth").replace(/\beps\s+growth\b/gi, "epsGrowth")
      .replace(/\bnet\s+margin\b/gi, "netMargin").replace(/\bop(?:erating)?\s+margin\b/gi, "opMargin")
      .replace(/\bearnings\s+yield\b/gi, "earningsYield").replace(/\bfcf\s+yield\b/gi, "fcfYield")
      .replace(/\b3y\s+return\b/gi, "perf3y").replace(/\b5y\s+return\b/gi, "perf5y")
      .replace(/\b1y\s+return\b/gi, "perf1y").replace(/\baltman\s+z\b/gi, "altmanZ")
      .replace(/\bf[\s-]?score\b/gi, "piotroski").replace(/\bgraham\s+number\b/gi, "grahamNumber")
      .replace(/\bgraham\s+upside\b/gi, "grahamUpside");
    s = s.replace(/\b(less\s+than\s+or\s+equal\s+to|at\s+most|up\s+to)\b/gi, "<=")
      .replace(/\b(greater\s+than\s+or\s+equal\s+to|at\s+least|minimum|min)\b/gi, ">=")
      .replace(/\b(less\s+than|below|under)\b/gi, "<")
      .replace(/\b(greater\s+than|above|over|more\s+than)\b/gi, ">")
      .replace(/\b(equal\s+to|equals|is)\b/gi, "==");
    s = s.replace(/\b(roce?|roic|roe|roa|score|revGrowth|epsGrowth|divYield|opMargin|netMargin|perf3y|perf5y|grahamUpside|piotroski|altmanZ)\s+(-?\d+(?:\.\d+)?)\b/gi, "$1 >= $2");
    s = s.replace(/\b(pe|pb|ps|peg|debtToEquity|de|evEbitda)\s+(\d+(?:\.\d+)?)\b/gi, "$1 <= $2");
    s = s.replace(/(\d+(?:\.\d+)?)\s*%/g, "$1").replace(/[₹$]\s*(\d)/g, "$1");
    s = s.replace(/,\s*(?=[A-Za-z(])/g, " AND ");
    s = s.replace(/\bAND\b/gi, "&&").replace(/\bOR\b/gi, "||").replace(/\bNOT\b/gi, "!");
    return s.replace(/\s+/g, " ").trim();
  }

  function tokenize(input) {
    const tokens = [];
    let i = 0;
    while (i < input.length) {
      const ch = input[i];
      if (/\s/.test(ch)) { i++; continue; }
      const two = input.slice(i, i + 2);
      if (["&&", "||", "<=", ">=", "==", "!="].includes(two)) { tokens.push({ t: "op", v: two }); i += 2; continue; }
      if ("<>+-*/()!=".includes(ch)) { tokens.push({ t: ch === "(" || ch === ")" ? ch : "op", v: ch === "=" ? "==" : ch }); i++; continue; }
      if (ch === "'" || ch === '"') {
        const quote = ch; i++; let str = "";
        while (i < input.length && input[i] !== quote) str += input[i++];
        if (input[i] !== quote) throw new Error("Unterminated string literal");
        i++; tokens.push({ t: "str", v: str }); continue;
      }
      if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(input[i + 1] || ""))) {
        let num = ""; while (i < input.length && /[0-9.]/.test(input[i])) num += input[i++];
        const val = parseFloat(num); if (Number.isNaN(val)) throw new Error(`Invalid number: ${num}`);
        tokens.push({ t: "num", v: val }); continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let id = ""; while (i < input.length && /[A-Za-z0-9_]/.test(input[i])) id += input[i++];
        const low = id.toLowerCase();
        if (low === "true") tokens.push({ t: "bool", v: true });
        else if (low === "false") tokens.push({ t: "bool", v: false });
        else tokens.push({ t: "id", v: id });
        continue;
      }
      throw new Error(`Unexpected character '${ch}'`);
    }
    return tokens;
  }

  function parseExpression(rawInput) {
    const normalized = normalizeNaturalQuery(rawInput);
    if (!normalized) return { normalized: "", ast: null, fn: () => true };
    const tokens = tokenize(normalized);
    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];

    function parseOr() {
      let left = parseAnd();
      while (peek() && peek().t === "op" && peek().v === "||") { next(); left = { type: "bin", op: "||", left, right: parseAnd() }; }
      return left;
    }
    function parseAnd() {
      let left = parseCompare();
      while (peek() && peek().t === "op" && peek().v === "&&") { next(); left = { type: "bin", op: "&&", left, right: parseCompare() }; }
      return left;
    }
    function parseCompare() {
      let left = parseAdd();
      while (peek() && peek().t === "op" && ["<", "<=", ">", ">=", "==", "!="].includes(peek().v)) {
        const op = next().v; left = { type: "cmp", op, left, right: parseAdd() };
      }
      return left;
    }
    function parseAdd() {
      let left = parseMul();
      while (peek() && peek().t === "op" && ["+", "-"].includes(peek().v)) { const op = next().v; left = { type: "math", op, left, right: parseMul() }; }
      return left;
    }
    function parseMul() {
      let left = parseUnary();
      while (peek() && peek().t === "op" && ["*", "/"].includes(peek().v)) { const op = next().v; left = { type: "math", op, left, right: parseUnary() }; }
      return left;
    }
    function parseUnary() {
      if (peek() && peek().t === "op" && ["-", "+", "!"].includes(peek().v)) { const op = next().v; return { type: "unary", op, arg: parseUnary() }; }
      return parsePrimary();
    }
    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error("Unexpected end of expression");
      if (tok.t === "(") { next(); const inner = parseOr(); if (!peek() || peek().t !== ")") throw new Error("Missing closing ')'"); next(); return inner; }
      if (tok.t === "num" || tok.t === "str" || tok.t === "bool") { next(); return { type: "lit", v: tok.v }; }
      if (tok.t === "id") {
        next();
        const mapped = FIELD_ALIASES[tok.v.toLowerCase()];
        const custom = state.customCols.find((c) => c.key.toLowerCase() === tok.v.toLowerCase());
        if (!mapped && !custom) throw new Error(`Unknown field '${tok.v}'`);
        return { type: "var", key: mapped || custom.key };
      }
      throw new Error(`Unexpected token '${tok.v}'`);
    }

    const ast = parseOr();
    if (pos < tokens.length) throw new Error(`Unexpected '${tokens[pos].v}'`);

    function evalNode(node, r) {
      switch (node.type) {
        case "lit": return node.v;
        case "var": return r[node.key];
        case "unary": {
          const v = evalNode(node.arg, r);
          if (node.op === "!") return !v;
          if (v == null) return null;
          return node.op === "-" ? -v : +v;
        }
        case "math": {
          const a = evalNode(node.left, r), b = evalNode(node.right, r);
          if (a == null || b == null || typeof a !== "number" || typeof b !== "number") return null;
          if (node.op === "/" && b === 0) return null;
          return node.op === "+" ? a + b : node.op === "-" ? a - b : node.op === "*" ? a * b : a / b;
        }
        case "cmp": {
          const a = evalNode(node.left, r), b = evalNode(node.right, r);
          if (a == null || b == null) return false;
          if (typeof a === "string" && typeof b === "string") {
            const al = a.toLowerCase(), bl = b.toLowerCase();
            if (node.op === "==") return al === bl || al.includes(bl);
            if (node.op === "!=") return al !== bl;
            return false;
          }
          if (node.op === "<") return a < b; if (node.op === "<=") return a <= b;
          if (node.op === ">") return a > b; if (node.op === ">=") return a >= b;
          if (node.op === "==") return a === b; if (node.op === "!=") return a !== b;
          return false;
        }
        case "bin":
          return node.op === "&&"
            ? Boolean(evalNode(node.left, r)) && Boolean(evalNode(node.right, r))
            : Boolean(evalNode(node.left, r)) || Boolean(evalNode(node.right, r));
      }
      return null;
    }
    return { normalized, ast, fn: (r) => evalNode(ast, r) };
  }

  // --- Helpers & Per-Stock Formatting ---
  const $ = (id) => document.getElementById(id);
  const esc = (str) => String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function showToast(msg, ms = 2500) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.add("hidden"), ms);
  }

  const curSymFor = (s) => (s && s.market === "india" ? "₹" : "$");
  const fmtPrice = (v, s) => {
    if (v == null) return "—";
    const sym = curSymFor(s);
    if (v < 1) return `${sym}${v.toFixed(2)}`;
    const locale = s && s.market === "india" ? "en-IN" : "en-US";
    return `${sym}${v.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  function fmtMcap(v, s) {
    if (v == null) return "—";
    if (s && s.market === "india") {
      if (v >= 100000) return `₹${(v / 100000).toFixed(2)}L Cr`;
      if (v >= 1000) return `₹${Math.round(v).toLocaleString("en-IN")} Cr`;
      return `₹${v.toFixed(1)} Cr`;
    }
    if (v >= 1000000) return `$${(v / 1000000).toFixed(2)}T`;
    if (v >= 1000) return `$${(v / 1000).toFixed(1)}B`;
    return `$${v.toFixed(0)}M`;
  }

  const fmtNum = (v, d = 1) => (v == null || Number.isNaN(v) ? "—" : v.toFixed(d));
  const fmtPct = (v, d = 1, signed = false) => (v == null || Number.isNaN(v) ? "—" : `${signed && v > 0 ? "+" : ""}${v.toFixed(d)}%`);

  function median(arr) {
    const clean = arr.filter((x) => typeof x === "number" && !Number.isNaN(x)).sort((a, b) => a - b);
    if (!clean.length) return null;
    const mid = Math.floor(clean.length / 2);
    return clean.length % 2 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
  }
  function quantile(sorted, q) {
    if (!sorted.length) return 0;
    const pos = (sorted.length - 1) * q, base = Math.floor(pos), rest = pos - base;
    return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
  }

  // --- Unified Data Loader (Standalone embedded GZ or single /api/all fetch) ---
  async function decodeEmbeddedPayload() {
    const tag = $("equiscope-data-gz");
    if (!tag) throw new Error("Embedded dataset missing");
    const b64 = tag.textContent.trim();
    const binStr = atob(b64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    if (typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("gzip");
      const stream = new Blob([bytes]).stream().pipeThrough(ds);
      const text = await new Response(stream).text();
      return JSON.parse(text);
    }
    throw new Error("Your browser lacks DecompressionStream gzip support. Please use Chrome 80+, Edge 80+, Firefox 113+, or Safari 16.4+.");
  }

  async function loadAllData() {
    $("loading-state").classList.remove("hidden");
    $("empty-state").classList.add("hidden");
    $("pagination").classList.add("hidden");
    $("table-body").innerHTML = "";
    try {
      const payload = IS_STANDALONE
        ? await decodeEmbeddedPayload()
        : await (async () => {
            const res = await fetch("/api/all");
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })();
      state.meta = payload.meta;
      state.fields = payload.fields;
      state.allRows = payload.rows.map((arr) => {
        const obj = {};
        for (let i = 0; i < payload.fields.length; i++) obj[payload.fields[i]] = arr[i];
        return obj;
      });
      state.loadFailed = false;

      $("cnt-all").textContent = state.allRows.length.toLocaleString();
      $("cnt-india").textContent = (state.meta.markets?.india || 0).toLocaleString();
      $("cnt-america").textContent = (state.meta.markets?.america || 0).toLocaleString();
      $("loading-state").classList.add("hidden");
      switchMarket(state.market);
    } catch (err) {
      state.loadFailed = true;
      $("loading-state").classList.add("hidden");
      $("empty-title").textContent = "Could not load market data";
      $("btn-empty-reset").textContent = "Retry Loading Market";
      $("empty-state").classList.remove("hidden");
      $("empty-reason").textContent = err.message;
      $("data-freshness").innerHTML = `<span class="fresh-dot" style="background:var(--neg)"></span> Load failed (${esc(err.message)})`;
    }
  }

  // Zero-network instant market switching across All (13,108) / India (5,461) / US (7,647)
  function switchMarket(market) {
    state.market = market;
    ["all", "india", "america"].forEach((m) => $(`mkt-${m}`).classList.toggle("active", m === market));

    state.rows = market === "all" ? state.allRows : state.allRows.filter((r) => r.market === market);
    computeCustomColumns();

    const exCounts = {}, secCounts = {};
    for (const r of state.rows) {
      exCounts[r.exchange] = (exCounts[r.exchange] || 0) + 1;
      secCounts[r.sector] = (secCounts[r.sector] || 0) + 1;
    }

    const exSel = $("filter-exchange"), prevEx = exSel.value;
    exSel.innerHTML = `<option value="">All Exchanges</option>` +
      Object.entries(exCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<option value="${esc(k)}">${esc(k)} (${v.toLocaleString()})</option>`).join("");
    if (exCounts[prevEx]) exSel.value = prevEx;

    const secSel = $("filter-sector"), prevSec = secSel.value;
    secSel.innerHTML = `<option value="">All Sectors</option>` +
      Object.entries(secCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<option value="${esc(k)}">${esc(k)} (${v.toLocaleString()})</option>`).join("");
    if (secCounts[prevSec]) secSel.value = prevSec;

    if (state.meta) {
      const d = new Date(state.meta.fetchedAt);
      const niceDate = isNaN(d) ? state.meta.fetchedAt : d.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
      const modeTag = IS_STANDALONE ? "Offline Snapshot" : state.meta.source;
      const fx = state.meta.usdInr ? ` · USD/INR ${state.meta.usdInr}` : "";
      $("data-freshness").innerHTML = `<span class="fresh-dot"></span> ${esc(modeTag)} · ${state.rows.length.toLocaleString()} stocks${fx} · ${esc(niceDate)}`;
    }

    renderPresets();
    applyAllFilters();
  }

  function computeCustomColumns() {
    for (const col of state.customCols) {
      try {
        const parsed = parseExpression(col.expr);
        for (const r of state.allRows) {
          const val = parsed.fn(r);
          r[col.key] = typeof val === "number" && Number.isFinite(val) ? Math.round(val * 100) / 100 : null;
        }
      } catch {
        for (const r of state.allRows) r[col.key] = null;
      }
    }
    renderCustomColsBar();
  }

  // --- Filtering & Sorting ---
  function compileCurrentQuery() {
    const q = $("query-input").value.trim();
    state.query = q;
    const status = $("query-status"), inp = $("query-input");
    if (!q) {
      state.compiledQuery = () => true;
      inp.classList.remove("invalid");
      status.className = "parsed-badge ok";
      status.innerHTML = `Showing full universe · Try <code>ROCE &gt;= 30 AND PE &gt; 0 AND PE &lt; 15</code> or <code>market == "india" AND penny stocks</code>`;
      return true;
    }
    try {
      const parsed = parseExpression(q);
      state.compiledQuery = parsed.fn;
      inp.classList.remove("invalid");
      status.className = "parsed-badge ok";
      status.innerHTML = `<strong>Parsed:</strong> ${esc(parsed.normalized)}`;
      return true;
    } catch (err) {
      state.compiledQuery = () => true;
      inp.classList.add("invalid");
      status.className = "parsed-badge err";
      status.textContent = `Query error: ${err.message}`;
      return false;
    }
  }

  function applyAllFilters(resetPage = true) {
    if (!compileCurrentQuery()) return;
    const search = $("search-box").value.trim().toLowerCase();
    const ex = $("filter-exchange").value;
    const tier = $("filter-tier").value;
    const sector = $("filter-sector").value;
    const mb = $("filter-mb").value;

    const activeAdv = Object.entries(state.advRanges).filter(([, r]) => r.min != null || r.max != null);
    const totalAdv = activeAdv.length + Object.values(state.flags).filter(Boolean).length;
    $("adv-badge").textContent = totalAdv;
    $("adv-badge").classList.toggle("hidden", totalAdv === 0);

    const out = [];
    for (const r of state.rows) {
      if (state.watchlistOnly && !state.watchlist.has(r.symbol)) continue;
      if (ex && r.exchange !== ex) continue;
      if (tier === "PENNY_PRICE") { if (!r.isPenny) continue; }
      else if (tier && r.tier !== tier) continue;
      if (sector && r.sector !== sector) continue;
      if (mb) {
        const best = Math.max(r.perf3y ?? -999, r.perf5y ?? -999);
        if (mb === "2x" && best < 100) continue;
        if (mb === "3x" && best < 200) continue;
        if (mb === "5x" && best < 400) continue;
        if (mb === "10x" && best < 900) continue;
      }
      if (state.flags.excludeFin && r.isFinancial) continue;
      if (state.flags.posPe && !(r.pe != null && r.pe > 0)) continue;
      if (state.flags.hasRoce && r.roce == null) continue;
      if (state.flags.liquid && !(r.avgVolume30d != null && r.avgVolume30d >= 50000)) continue;

      let failAdv = false;
      for (const [k, rng] of activeAdv) {
        const val = r[k];
        if (val == null || (rng.min != null && val < rng.min) || (rng.max != null && val > rng.max)) { failAdv = true; break; }
      }
      if (failAdv) continue;
      if (search && !`${r.ticker} ${r.name} ${r.sector} ${r.industry}`.toLowerCase().includes(search)) continue;
      if (!state.compiledQuery(r)) continue;
      out.push(r);
    }

    sortRows(out);
    state.filtered = out;
    if (resetPage) state.page = 1;
    updateSummary();
    if (state.view === "table") renderTable();
    else renderScatter();
  }

  function sortRows(arr) {
    // Normalize Market Cap sorting by USD across mixed India+US markets
    const key = state.sortKey === "marketCap" && state.market === "all" ? "mcapUsdM" : state.sortKey;
    const mul = state.sortDir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      if (key === "company") return a.name.localeCompare(b.name) * mul;
      const va = a[key], vb = b[key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * mul;
    });
  }

  function updateSummary() {
    const rows = state.filtered, total = state.rows.length || 1;
    $("sum-matches").textContent = rows.length.toLocaleString();
    $("sum-pct").textContent = `${((rows.length / total) * 100).toFixed(1)}% of ${total.toLocaleString()} stocks`;
    $("exp-shortlist-cnt").textContent = `${rows.length.toLocaleString()} rows`;

    const mRoce = median(rows.map((r) => r.roce));
    const mRoic = median(rows.map((r) => r.roic));
    const mPe = median(rows.map((r) => (r.pe != null && r.pe > 0 ? r.pe : null)));
    const mScore = median(rows.map((r) => r.score));
    const m3y = median(rows.map((r) => r.perf3y));
    const m5y = median(rows.map((r) => r.perf5y));
    const penny = rows.filter((r) => r.isPenny).length;
    const mbag = rows.filter((r) => ["3x+", "5x+", "10x+"].includes(r.multibaggerTag)).length;

    $("sum-roce").textContent = mRoce != null ? `${mRoce.toFixed(1)}%` : "—";
    $("sum-roic").textContent = `ROIC median ${mRoic != null ? mRoic.toFixed(1) + "%" : "—"}`;
    $("sum-pe").textContent = mPe != null ? `${mPe.toFixed(1)}×` : "—";
    $("sum-score").textContent = `Score median ${mScore != null ? mScore.toFixed(0) : "—"}`;
    $("sum-3y").textContent = m3y != null ? `${m3y > 0 ? "+" : ""}${m3y.toFixed(0)}%` : "—";
    $("sum-3y").className = "s-value " + (m3y == null ? "" : m3y >= 0 ? "pos" : "neg");
    $("sum-5y").textContent = `5Y median ${m5y != null ? (m5y > 0 ? "+" : "") + m5y.toFixed(0) + "%" : "—"}`;
    $("sum-breadth").textContent = `${penny.toLocaleString()} / ${mbag.toLocaleString()}`;
    $("sum-breadth-sub").textContent = `penny stocks / 3x+ multibaggers`;
    $("watchlist-count").textContent = state.watchlist.size;
  }

  // --- Table Rendering ---
  function getActiveColumns() {
    const base = COLUMNS.filter((c) => c.always || state.visibleCols.has(c.key));
    const custom = state.customCols.map((c) => ({ key: c.key, label: c.label, fmt: "custom", isCustom: true }));
    return [...base, ...custom];
  }

  function renderCell(r, col) {
    const v = r[col.key];
    switch (col.fmt) {
      case "price": return fmtPrice(v, r);
      case "mcap": return fmtMcap(v, r);
      case "num1": return fmtNum(v, 1);
      case "num2": return fmtNum(v, 2);
      case "int": return v == null ? "—" : String(Math.round(v));
      case "pct1": return fmtPct(v, 1);
      case "pct2": return fmtPct(v, 2);
      case "pctColor":
        return v == null ? `<span class="muted">—</span>` : `<span class="${v >= 0 ? "pos" : "neg"}">${fmtPct(v, 1, true)}</span>`;
      case "roceBar": {
        if (v == null) return `<span class="muted">—</span>`;
        const w = Math.max(0, Math.min(100, (v / 45) * 100));
        const cls = v < 0 ? "neg" : v < 12 ? "warn" : "";
        const basis = r.roceBasis === "FY" ? `<span class="basis-dot" title="Annual FY basis">FY</span>` : "";
        return `<span class="bar-cell"><span class="micro-bar ${cls}"><i style="width:${w}%"></i></span><span>${v.toFixed(1)}%${basis}</span></span>`;
      }
      case "score": {
        if (v == null) return `<span class="muted">—</span>`;
        const cls = v >= 68 ? "score-hi" : v >= 45 ? "score-mid" : "score-lo";
        return `<span class="score-pill ${cls}">${v.toFixed(0)}</span>`;
      }
      case "custom":
        return v == null ? `<span class="muted">—</span>` : `<span class="${v < 0 ? "neg" : ""}">${v.toFixed(2)}</span>`;
      default:
        return v == null ? "—" : esc(v);
    }
  }

  function renderTable() {
    const cols = getActiveColumns();
    const thead = $("table-head"), tbody = $("table-body");
    thead.innerHTML = `<tr><th class="star-col" aria-label="Watchlist"></th>${cols.map((c) => {
      const sorted = state.sortKey === c.key;
      const arrow = sorted ? (state.sortDir === "asc" ? "▲" : "▼") : "";
      return `<th class="${c.left ? "left" : ""} ${sorted ? "sorted" : ""}" data-sort="${esc(c.key)}">${esc(c.label)}${arrow ? `<span class="sort-ind">${arrow}</span>` : ""}</th>`;
    }).join("")}</tr>`;

    thead.querySelectorAll("th[data-sort]").forEach((th) => {
      th.addEventListener("click", () => {
        const k = th.dataset.sort;
        if (state.sortKey === k) state.sortDir = state.sortDir === "desc" ? "asc" : "desc";
        else { state.sortKey = k; state.sortDir = ["pe", "pb", "debtToEquity", "company"].includes(k) ? "asc" : "desc"; }
        sortRows(state.filtered);
        renderTable();
      });
    });

    const total = state.filtered.length;
    if (total === 0) {
      tbody.innerHTML = "";
      state.loadFailed = false;
      $("empty-title").textContent = "No stocks match this screen";
      $("btn-empty-reset").textContent = "Show All Market Stocks";
      $("empty-state").classList.remove("hidden");
      $("pagination").classList.add("hidden");
      $("empty-reason").textContent = state.watchlistOnly
        ? "Your watchlist has no stocks matching the active query."
        : "Try relaxing a threshold, checking another exchange, or clearing the query.";
      return;
    }

    $("empty-state").classList.add("hidden");
    $("pagination").classList.remove("hidden");

    const maxPage = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > maxPage) state.page = maxPage;
    const start = (state.page - 1) * state.pageSize;
    const slice = state.filtered.slice(start, start + state.pageSize);

    tbody.innerHTML = slice.map((r) => {
      const starred = state.watchlist.has(r.symbol);
      const tags = [];
      if (state.market === "all") tags.push(`<span class="tag ${r.market === "india" ? "tag-ind" : "tag-us"}">${r.market === "india" ? "IN" : "US"}</span>`);
      if (r.isPenny) tags.push(`<span class="tag tag-penny">Penny</span>`);
      if (r.multibaggerTag) tags.push(`<span class="tag tag-mb">${esc(r.multibaggerTag)}</span>`);
      if (r.isFinancial) tags.push(`<span class="tag tag-fin">Fin</span>`);

      const tds = cols.map((c) => {
        if (c.key === "company") {
          return `<td class="left"><div class="co-cell">
            <div class="co-top"><span class="co-ticker">${esc(r.ticker)}</span><span class="co-exch">${esc(r.exchange)}</span><span class="tag-row">${tags.join("")}</span></div>
            <div class="co-name" title="${esc(r.name)} · ${esc(r.sector)}">${esc(r.name)} · <span class="muted">${esc(r.sector)}</span></div>
          </div></td>`;
        }
        return `<td>${renderCell(r, c)}</td>`;
      }).join("");
      return `<tr data-symbol="${esc(r.symbol)}"><td class="star-col"><button class="star-btn ${starred ? "starred" : ""}" data-star="${esc(r.symbol)}" type="button" title="Toggle watchlist">${starred ? "★" : "☆"}</button></td>${tds}</tr>`;
    }).join("");

    tbody.querySelectorAll("button[data-star]").forEach((btn) => btn.addEventListener("click", (e) => { e.stopPropagation(); toggleWatchlist(btn.dataset.star); }));
    tbody.querySelectorAll("tr[data-symbol]").forEach((tr) => tr.addEventListener("click", () => {
      const stock = state.allRows.find((s) => s.symbol === tr.dataset.symbol);
      if (stock) openDrawer(stock);
    }));

    $("page-info").textContent = `Showing ${(start + 1).toLocaleString()}–${Math.min(start + slice.length, total).toLocaleString()} of ${total.toLocaleString()} matching stocks`;
    $("page-num").textContent = `${state.page} / ${maxPage}`;
    $("btn-prev-page").disabled = state.page <= 1;
    $("btn-next-page").disabled = state.page >= maxPage;
  }

  // --- Scatter Plot ---
  function renderScatter() {
    const canvas = $("scatter-canvas"), box = canvas.parentElement;
    const w = box.clientWidth || 800, h = box.clientHeight || 500;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const st = getComputedStyle(document.documentElement);
    const cBg = st.getPropertyValue("--bg").trim(), cBorder = st.getPropertyValue("--border").trim();
    const cInk = st.getPropertyValue("--ink").trim(), cInk3 = st.getPropertyValue("--ink-3").trim();
    const cAccent = st.getPropertyValue("--accent").trim(), cNeg = st.getPropertyValue("--neg").trim();

    ctx.fillStyle = cBg; ctx.fillRect(0, 0, w, h);
    const xKey = $("chart-x").value || "pe", yKey = $("chart-y").value || "roce";
    const colorMode = $("chart-color").value || "tier", clip = $("chart-clip").checked;

    let pts = state.filtered.filter((r) => typeof r[xKey] === "number" && typeof r[yKey] === "number" && Number.isFinite(r[xKey]) && Number.isFinite(r[yKey]));
    if (xKey === "pe") pts = pts.filter((r) => r.pe > 0);
    if (!pts.length) {
      ctx.fillStyle = cInk3; ctx.font = "600 14px Plus Jakarta Sans, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("No stocks have both selected metrics populated.", w / 2, h / 2);
      $("chart-count-note").textContent = "0 plotted"; state.chartPoints = []; return;
    }

    const xs = pts.map((r) => r[xKey]).sort((a, b) => a - b), ys = pts.map((r) => r[yKey]).sort((a, b) => a - b);
    let xMin = clip ? quantile(xs, 0.02) : xs[0], xMax = clip ? quantile(xs, 0.96) : xs[xs.length - 1];
    let yMin = clip ? quantile(ys, 0.02) : ys[0], yMax = clip ? quantile(ys, 0.96) : ys[ys.length - 1];
    if (xKey === "pe") { xMin = 0; xMax = Math.max(xMax, 20); }
    if (yKey === "roce" || yKey === "roic") yMax = Math.max(yMax, 38);
    const xPad = (xMax - xMin) * 0.06 || 1, yPad = (yMax - yMin) * 0.08 || 1;
    xMin -= xPad * (xKey === "pe" ? 0 : 1); xMax += xPad; yMin -= yPad; yMax += yPad;

    const pad = { l: 58, r: 24, t: 24, b: 44 }, pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const tx = (v) => pad.l + ((Math.max(xMin, Math.min(xMax, v)) - xMin) / (xMax - xMin)) * pw;
    const ty = (v) => pad.t + ph - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * ph;

    if (xKey === "pe" && ["roce", "roic", "roe"].includes(yKey) && xMax >= 15 && yMax >= 30) {
      const qx = tx(15), qy = ty(30);
      ctx.fillStyle = "rgba(15, 107, 74, 0.08)";
      ctx.fillRect(pad.l, pad.t, qx - pad.l, Math.max(0, qy - pad.t));
      ctx.save(); ctx.strokeStyle = cAccent; ctx.globalAlpha = 0.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(qx, pad.t); ctx.lineTo(qx, pad.t + ph); ctx.moveTo(pad.l, qy); ctx.lineTo(pad.l + pw, qy); ctx.stroke(); ctx.restore();
      ctx.fillStyle = cAccent; ctx.font = "700 10.5px Plus Jakarta Sans, sans-serif"; ctx.textAlign = "left";
      ctx.fillText("SWEET SPOT (≥30% & PE ≤15)", pad.l + 8, pad.t + 16);
    }

    ctx.strokeStyle = cBorder; ctx.lineWidth = 1; ctx.fillStyle = cInk3; ctx.font = "500 11px JetBrains Mono, monospace";
    for (let i = 0; i <= 5; i++) {
      const yv = yMin + (i / 5) * (yMax - yMin), y = ty(yv);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
      ctx.textAlign = "right"; ctx.fillText(yv.toFixed(0), pad.l - 8, y + 4);
      const xv = xMin + (i / 5) * (xMax - xMin), x = tx(xv);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillText(xv.toFixed(0), x, pad.t + ph + 18);
    }

    const xLabel = (CHART_AXES.find((a) => a[0] === xKey) || [xKey, xKey])[1];
    const yLabel = (CHART_AXES.find((a) => a[0] === yKey) || [yKey, yKey])[1];
    ctx.fillStyle = cInk; ctx.font = "600 11.5px Plus Jakarta Sans, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(xLabel, pad.l + pw / 2, h - 10);
    ctx.save(); ctx.translate(16, pad.t + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(yLabel, 0, 0); ctx.restore();

    const tierColors = { "Mega Cap": "#0f6b4a", "Large Cap": "#1f5c8f", "Mid Cap": "#2e8b6a", "Small Cap": "#d08700", "Micro Cap": "#b85c38", "Nano Cap": "#8c4a4a" };
    const plotSubset = pts.length > 2200 ? pts.slice(0, 2200) : pts;
    const maxCap = Math.max(...plotSubset.map((r) => r.mcapUsdM || 1), 1);
    const drawn = [];

    for (const r of plotSubset) {
      const x = tx(r[xKey]), y = ty(r[yKey]);
      const rad = r.mcapUsdM > 0 ? Math.max(3.2, Math.min(13, 3 + Math.sqrt(r.mcapUsdM / maxCap) * 14)) : 3.2;
      let fill = cAccent;
      if (colorMode === "tier") fill = r.isPenny ? "#d97706" : (tierColors[r.tier] || "#64748b");
      else if (colorMode === "score") fill = r.score == null ? "#94a3b8" : r.score >= 68 ? cAccent : r.score >= 45 ? "#2563eb" : cNeg;
      else if (colorMode === "perf3y") fill = r.perf3y == null ? "#94a3b8" : r.perf3y >= 200 ? "#047857" : r.perf3y >= 0 ? "#2ea577" : cNeg;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = fill; ctx.globalAlpha = plotSubset.length > 400 ? 0.45 : 0.78; ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = cBg; ctx.lineWidth = 0.8; ctx.stroke();
      drawn.push({ x, y, rad, stock: r });
    }
    ctx.globalAlpha = 1;

    // Collision-free labels for top 14 by USD Market Cap
    const topLabels = [...drawn].sort((a, b) => (b.stock.mcapUsdM || 0) - (a.stock.mcapUsdM || 0)).slice(0, 14);
    const placed = [];
    ctx.fillStyle = cInk; ctx.font = "600 10.5px JetBrains Mono, monospace"; ctx.textAlign = "left";
    for (const p of topLabels) {
      const txt = p.stock.ticker, tw = ctx.measureText(txt).width, th = 12;
      const cands = [[p.x + p.rad + 4, p.y + 3], [p.x - p.rad - tw - 4, p.y + 3], [p.x - tw / 2, p.y - p.rad - 5], [p.x - tw / 2, p.y + p.rad + 12]];
      for (const [cx0, cy0] of cands) {
        const lx = Math.max(pad.l + 2, Math.min(cx0, w - pad.r - tw - 2));
        const ly = Math.max(pad.t + th, Math.min(cy0, pad.t + ph - 4));
        const boxR = { x1: lx - 2, y1: ly - th, x2: lx + tw + 2, y2: ly + 2 };
        if (!placed.some((b) => !(boxR.x2 < b.x1 || boxR.x1 > b.x2 || boxR.y2 < b.y1 || boxR.y1 > b.y2))) {
          ctx.fillText(txt, lx, ly); placed.push(boxR); break;
        }
      }
    }
    state.chartPoints = drawn;
    $("chart-count-note").textContent = `${plotSubset.length.toLocaleString()} plotted${pts.length > plotSubset.length ? ` (top ${plotSubset.length} of ${pts.length})` : ""} · Click any bubble to inspect`;
  }

  function setupScatterEvents() {
    const canvas = $("scatter-canvas"), tt = $("chart-tooltip");
    const hitTest = (e) => {
      const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
      let best = null, bestDist = Infinity;
      for (const p of state.chartPoints) {
        const d = Math.hypot(mx - p.x, my - p.y);
        if (d <= p.rad + 5 && d < bestDist) { best = p; bestDist = d; }
      }
      return { best, mx, my, rw: rect.width };
    };
    canvas.addEventListener("mousemove", (e) => {
      const { best, mx, my, rw } = hitTest(e);
      if (!best) { tt.classList.add("hidden"); canvas.style.cursor = "crosshair"; return; }
      canvas.style.cursor = "pointer";
      const s = best.stock;
      tt.innerHTML = `<div class="tt-title">${esc(s.ticker)} <span class="co-exch">${esc(s.exchange)}</span></div>
        <div class="tt-sub">${esc(s.name)}</div>
        <div class="tt-grid">
          <span class="muted">Price</span><span>${fmtPrice(s.price, s)}</span>
          <span class="muted">Mkt Cap</span><span>${fmtMcap(s.marketCap, s)}</span>
          <span class="muted">ROCE</span><span>${fmtPct(s.roce)}</span>
          <span class="muted">P/E</span><span>${fmtNum(s.pe)}</span>
          <span class="muted">3Y Ret</span><span>${fmtPct(s.perf3y, 1, true)}</span>
          <span class="muted">Score</span><span>${fmtNum(s.score, 0)}</span>
        </div>`;
      tt.classList.remove("hidden");
      tt.style.left = `${Math.max(8, mx + 14 > rw - 220 ? mx - 215 : mx + 14)}px`;
      tt.style.top = `${Math.max(8, my - 10)}px`;
    });
    canvas.addEventListener("mouseleave", () => tt.classList.add("hidden"));
    canvas.addEventListener("click", (e) => { const { best } = hitTest(e); if (best) openDrawer(best.stock); });
  }

  // --- Detail Drawer & Valuation Calculator ---
  function openDrawer(s) {
    state.activeStock = s;
    $("d-ticker").textContent = s.ticker;
    $("d-exch").textContent = s.exchange;
    $("d-name").textContent = s.name;
    $("d-sector").textContent = `${s.market === "india" ? "India" : "US"} · ${s.sector} · ${s.industry} · ${s.tier}`;
    $("d-price").textContent = fmtPrice(s.price, s);
    const ch = $("d-change");
    ch.textContent = s.changePct != null ? `${s.changePct > 0 ? "+" : ""}${s.changePct.toFixed(2)}% today` : "—";
    ch.className = "mono " + (s.changePct == null ? "muted" : s.changePct >= 0 ? "pos" : "neg");

    const tags = [`<span class="tag ${s.market === "india" ? "tag-ind" : "tag-us"}">${s.market === "india" ? "India" : "US"}</span>`];
    if (s.isPenny) tags.push(`<span class="tag tag-penny">Penny</span>`);
    if (s.multibaggerTag) tags.push(`<span class="tag tag-mb">${esc(s.multibaggerTag)} Multibagger</span>`);
    if (s.isFinancial) tags.push(`<span class="tag tag-fin">Bank / Finance</span>`);
    $("d-tags").innerHTML = tags.join("");

    const star = $("d-star");
    const syncStar = () => { const st = state.watchlist.has(s.symbol); star.textContent = st ? "★" : "☆"; star.classList.toggle("starred", st); };
    syncStar();
    star.onclick = () => { toggleWatchlist(s.symbol); syncStar(); };

    const caveats = [];
    if (s.isPenny) caveats.push("Penny-priced stock: verify daily volume, circuit limits, promoter pledging, and corporate governance.");
    if ((s.roce != null && s.roce > 85) || (s.pe != null && s.pe > 0 && s.pe < 5)) caveats.push("Extreme ROCE (>85%) or ultra-low P/E (<5) can reflect one-time gains, cyclical peaks, or thin equity bases.");
    if (s.isFinancial) caveats.push("For banks & NBFCs, prefer ROE, ROA, and P/B over ROCE / Debt-to-Equity.");

    let rangeHtml = "";
    if (s.high52w && s.low52w && s.price && s.high52w > s.low52w) {
      const pct = Math.max(0, Math.min(100, ((s.price - s.low52w) / (s.high52w - s.low52w)) * 100));
      rangeHtml = `<div class="range-52w">
        <div class="range-52w-head"><span>52W Low ${fmtPrice(s.low52w, s)}</span><span>${fmtPct(s.pctFrom52h, 1)} from High</span><span>52W High ${fmtPrice(s.high52w, s)}</span></div>
        <div class="range-track"><div class="range-fill"></div><div class="range-marker" style="left:${pct}%"></div></div>
      </div>`;
    }

    const defaultGrowth = s.epsGrowth != null ? Math.max(5, Math.min(25, Math.round(s.epsGrowth))) : 12;
    const defaultPe = s.pe != null && s.pe > 0 ? Math.max(8, Math.min(25, Math.round(s.pe))) : 15;
    const unitLabel = s.market === "india" ? "Cr" : "M";
    const money = (v) => (v == null ? "—" : `${curSymFor(s)}${v.toLocaleString(s.market === "india" ? "en-IN" : "en-US", { maximumFractionDigits: 1 })} ${unitLabel}`);
    const ratioBlock = (title, items) => `<div class="ratio-section"><h4>${esc(title)}</h4><div class="ratio-grid">${items.map(([k, v, cls]) => `<div class="ratio-item"><span class="r-k">${esc(k)}</span><span class="r-v ${cls || ""}">${v}</span></div>`).join("")}</div></div>`;

    $("drawer-body").innerHTML = `
      ${caveats.length ? `<div class="caveat-banner">${caveats.map((c) => `<div>• ${esc(c)}</div>`).join("")}</div>` : ""}
      ${rangeHtml}
      <div class="calc-box">
        <h4><span>Intrinsic Value &amp; Multibagger Return Calculator</span><span class="mono muted" style="font-size:11px;text-transform:none;">EPS: ${s.eps != null ? fmtPrice(s.eps, s) : "N/A"} · Graham: ${s.grahamNumber != null ? fmtPrice(s.grahamNumber, s) : "N/A"}</span></h4>
        <div class="calc-inputs">
          <label>Expected EPS Growth (% / yr)<input id="calc-g" type="number" step="0.5" value="${defaultGrowth}" /></label>
          <label>Exit P/E Multiple (×)<input id="calc-pe" type="number" step="0.5" value="${defaultPe}" /></label>
          <label>Holding Period (Years)<input id="calc-yrs" type="number" min="1" max="20" step="1" value="5" /></label>
          <label>Required Return / Discount (%)<input id="calc-disc" type="number" step="0.5" value="12" /></label>
        </div>
        <div class="calc-outputs">
          <div class="calc-out"><div class="co-lbl">Target Price</div><div id="co-target" class="co-val">—</div></div>
          <div class="calc-out"><div class="co-lbl">Return Multiple</div><div id="co-mult" class="co-val">—</div></div>
          <div class="calc-out"><div class="co-lbl">Implied CAGR</div><div id="co-cagr" class="co-val">—</div></div>
          <div class="calc-out"><div class="co-lbl">Future EPS</div><div id="co-eps" class="co-val">—</div></div>
          <div class="calc-out"><div class="co-lbl">Fair Value Today</div><div id="co-pv" class="co-val">—</div></div>
          <div class="calc-out"><div class="co-lbl">Margin of Safety</div><div id="co-mos" class="co-val">—</div></div>
        </div>
      </div>
      ${ratioBlock("Returns & Capital Efficiency", [[`ROCE (${s.roceBasis || "TTM"})`, fmtPct(s.roce), s.roce >= 20 ? "pos" : ""], ["ROIC (TTM)", fmtPct(s.roic)], ["ROIC (FY)", fmtPct(s.roicFy)], ["ROE (TTM)", fmtPct(s.roe)], ["ROE (FY)", fmtPct(s.roeFy)], ["ROA (TTM)", fmtPct(s.roa)]])}
      ${ratioBlock("Valuation Multiples", [["P/E (TTM)", fmtNum(s.pe, 2)], ["P/B (FQ)", fmtNum(s.pb, 2)], ["P/S (TTM)", fmtNum(s.ps, 2)], ["EV / EBITDA", fmtNum(s.evEbitda, 2)], ["EV / EBIT", fmtNum(s.evEbit, 2)], ["PEG Ratio", fmtNum(s.peg, 2)], ["P / FCF", fmtNum(s.pFcf, 2)], ["Earnings Yield", fmtPct(s.earningsYield, 2)], ["FCF Yield", fmtPct(s.fcfYield, 2)], ["BVPS", fmtPrice(s.bvps, s)], ["Graham Number", fmtPrice(s.grahamNumber, s)], ["Graham Upside", fmtPct(s.grahamUpside, 1, true), s.grahamUpside > 0 ? "pos" : s.grahamUpside < 0 ? "neg" : ""]])}
      ${ratioBlock("Financials & Balance Sheet", [["Market Cap", fmtMcap(s.marketCap, s)], ["Market Cap (USD)", s.mcapUsdM != null ? `$${Math.round(s.mcapUsdM).toLocaleString()}M` : "—"], ["Enterprise Value", money(s.enterpriseValue)], ["Revenue (TTM)", money(s.revenue)], ["EBIT (TTM)", money(s.ebit)], ["EBITDA (TTM)", money(s.ebitda)], ["Net Income (TTM)", money(s.netIncome)], ["Free Cash Flow", money(s.fcf)], ["Total Debt", money(s.totalDebt)], ["Cash & ST Inv.", money(s.cash)], ["Net Cash / MCap", fmtPct(s.netCashPctMcap, 1, true)], ["Debt / Equity", fmtNum(s.debtToEquity, 2)], ["Current Ratio", fmtNum(s.currentRatio, 2)], ["Quick Ratio", fmtNum(s.quickRatio, 2)], ["Total Equity", money(s.totalEquity)]])}
      ${ratioBlock("Margins, Growth & Dividend", [["Gross Margin", fmtPct(s.grossMargin)], ["Operating Margin", fmtPct(s.opMargin)], ["EBITDA Margin", fmtPct(s.ebitdaMargin)], ["Net Margin", fmtPct(s.netMargin)], ["Revenue YoY", fmtPct(s.revGrowth, 1, true), s.revGrowth > 0 ? "pos" : s.revGrowth < 0 ? "neg" : ""], ["EPS YoY", fmtPct(s.epsGrowth, 1, true), s.epsGrowth > 0 ? "pos" : s.epsGrowth < 0 ? "neg" : ""], ["Net Inc. YoY", fmtPct(s.niGrowth, 1, true)], ["Dividend Yield", fmtPct(s.divYield, 2)], ["Payout Ratio", fmtPct(s.payoutRatio, 1)]])}
      ${ratioBlock("Performance, Technicals & Scores", [["1M Return", fmtPct(s.perf1m, 1, true)], ["3M Return", fmtPct(s.perf3m, 1, true)], ["6M Return", fmtPct(s.perf6m, 1, true)], ["YTD Return", fmtPct(s.perfYtd, 1, true)], ["3Y Return", fmtPct(s.perf3y, 1, true), s.perf3y > 0 ? "pos" : s.perf3y < 0 ? "neg" : ""], ["5Y Return", fmtPct(s.perf5y, 1, true), s.perf5y > 0 ? "pos" : s.perf5y < 0 ? "neg" : ""], ["All-Time Return", fmtPct(s.perfAll, 0, true)], ["RSI (14)", fmtNum(s.rsi, 1)], ["Beta (1Y)", fmtNum(s.beta, 2)], ["vs SMA 200", fmtPct(s.pctVsSma200, 1, true)], ["Float %", fmtPct(s.floatPct, 1)], ["Composite Score", s.score != null ? `${s.score.toFixed(1)} / 100` : "—"], ["Piotroski F-Score", s.piotroski != null ? `${s.piotroski} / 9` : "—"], ["Altman Z-Score", fmtNum(s.altmanZ, 2)], ["Beneish M-Score", fmtNum(s.beneishM, 2)]])}
    `;

    const recomputeCalc = () => {
      const g = (parseFloat($("calc-g").value) || 0) / 100;
      const exitPe = parseFloat($("calc-pe").value) || 0;
      const yrs = Math.max(1, parseFloat($("calc-yrs").value) || 5);
      const disc = (parseFloat($("calc-disc").value) || 12) / 100;
      if (s.eps == null || s.eps <= 0 || !s.price || s.price <= 0) {
        ["co-target", "co-mult", "co-cagr", "co-eps", "co-pv", "co-mos"].forEach((id) => ($(id).textContent = "N/A"));
        return;
      }
      const futureEps = s.eps * Math.pow(1 + g, yrs), target = futureEps * exitPe;
      const mult = target / s.price, cagr = (Math.pow(Math.max(0.001, mult), 1 / yrs) - 1) * 100;
      const pv = target / Math.pow(1 + disc, yrs), mos = ((pv - s.price) / s.price) * 100;
      $("co-eps").textContent = fmtPrice(futureEps, s);
      $("co-target").textContent = fmtPrice(target, s);
      $("co-mult").textContent = `${mult.toFixed(2)}×`; $("co-mult").className = "co-val " + (mult >= 2 ? "pos" : mult < 1 ? "neg" : "");
      $("co-cagr").textContent = `${cagr > 0 ? "+" : ""}${cagr.toFixed(1)}%`; $("co-cagr").className = "co-val " + (cagr >= disc * 100 ? "pos" : "neg");
      $("co-pv").textContent = fmtPrice(pv, s);
      $("co-mos").textContent = `${mos > 0 ? "+" : ""}${mos.toFixed(1)}%`; $("co-mos").className = "co-val " + (mos >= 0 ? "pos" : "neg");
    };
    ["calc-g", "calc-pe", "calc-yrs", "calc-disc"].forEach((id) => $(id).addEventListener("input", recomputeCalc));
    recomputeCalc();
    $("drawer-backdrop").classList.remove("hidden");
  }
  const closeDrawer = () => { $("drawer-backdrop").classList.add("hidden"); state.activeStock = null; };

  function toggleWatchlist(symbol) {
    if (state.watchlist.has(symbol)) { state.watchlist.delete(symbol); showToast(`Removed ${symbol} from Watchlist`); }
    else { state.watchlist.add(symbol); showToast(`Saved ${symbol} to Watchlist`); }
    saveJson("equiscope_watchlist", [...state.watchlist]);
    updateSummary();
    if (state.view === "table") renderTable();
  }

  function renderPresets() {
    const row = $("presets-row");
    const builtins = BUILTIN_PRESETS.map((p) => `<button class="preset-pill ${state.activePreset === p.id ? "active" : ""}" data-preset="${esc(p.id)}" type="button">${esc(p.label)}</button>`);
    const saved = state.savedScreens.map((p, i) => `<button class="preset-pill ${state.activePreset === `saved_${i}` ? "active" : ""}" data-saved="${i}" type="button">${esc(p.label)}<span class="del-saved" data-del-saved="${i}" title="Delete">×</span></button>`);
    row.innerHTML = [...builtins, ...saved].join("");
    row.querySelectorAll("button[data-preset]").forEach((btn) => btn.addEventListener("click", () => {
      const p = BUILTIN_PRESETS.find((x) => x.id === btn.dataset.preset); if (!p) return;
      state.activePreset = p.id; $("query-input").value = p.query;
      state.sortKey = p.sort; state.sortDir = p.dir; state.watchlistOnly = false;
      $("btn-watchlist").classList.remove("btn-active"); renderPresets(); applyAllFilters();
    }));
    row.querySelectorAll("button[data-saved]").forEach((btn) => btn.addEventListener("click", (e) => {
      if (e.target.dataset.delSaved !== undefined) {
        e.stopPropagation(); state.savedScreens.splice(Number(e.target.dataset.delSaved), 1);
        saveJson("equiscope_saved_screens", state.savedScreens); renderPresets(); showToast("Deleted saved screen"); return;
      }
      const s = state.savedScreens[Number(btn.dataset.saved)]; if (!s) return;
      state.activePreset = `saved_${btn.dataset.saved}`; $("query-input").value = s.query; renderPresets(); applyAllFilters();
    }));
  }

  function renderCustomColsBar() {
    const bar = $("custom-cols-bar");
    if (!state.customCols.length) { bar.classList.add("hidden"); bar.innerHTML = ""; return; }
    bar.classList.remove("hidden");
    bar.innerHTML = state.customCols.map((c, i) => `<span class="custom-col-tag" title="${esc(c.expr)}"><span>${esc(c.label)} = ${esc(c.expr)}</span><button type="button" data-del-col="${i}" aria-label="Remove">×</button></span>`).join("");
    bar.querySelectorAll("button[data-del-col]").forEach((b) => b.addEventListener("click", () => {
      state.customCols.splice(Number(b.dataset.delCol), 1); saveJson("equiscope_custom_cols", state.customCols);
      renderCustomColsBar(); if (state.view === "table") renderTable();
    }));
  }

  // --- Modals ---
  function openModal(title, html, onMount) {
    $("modal-title").textContent = title; $("modal-body").innerHTML = html;
    $("modal-backdrop").classList.remove("hidden"); if (onMount) onMount($("modal-body"));
  }
  const closeModal = () => $("modal-backdrop").classList.add("hidden");

  function openColumnsModal() {
    const pickable = COLUMNS.filter((c) => !c.always);
    openModal("Customize Table Columns",
      `<div class="col-picker-grid">${pickable.map((c) => `<label><input type="checkbox" data-col-key="${esc(c.key)}" ${state.visibleCols.has(c.key) ? "checked" : ""} /> ${esc(c.label)}</label>`).join("")}</div>
       <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px;"><button id="col-reset" class="btn btn-sm" type="button">Reset Defaults</button><button id="col-done" class="btn btn-sm btn-primary" type="button">Done</button></div>`,
      (body) => {
        body.querySelectorAll("input[data-col-key]").forEach((chk) => chk.addEventListener("change", () => {
          if (chk.checked) state.visibleCols.add(chk.dataset.colKey); else state.visibleCols.delete(chk.dataset.colKey);
          saveJson("equiscope_cols", [...state.visibleCols]); if (state.view === "table") renderTable();
        }));
        body.querySelector("#col-reset").addEventListener("click", () => { state.visibleCols = new Set(COLUMNS.filter((c) => c.def).map((c) => c.key)); saveJson("equiscope_cols", [...state.visibleCols]); openColumnsModal(); if (state.view === "table") renderTable(); });
        body.querySelector("#col-done").addEventListener("click", closeModal);
      });
  }

  function openCalcColModal() {
    openModal("Calculate Custom Formula Column",
      `<p style="margin-top:0;">Create a custom ratio computed across all <strong>${state.allRows.length.toLocaleString()}</strong> stocks (India + US).</p>
       <div style="display:flex;flex-direction:column;gap:10px;">
         <label style="font-size:12px;font-weight:600;">Column Label<input id="cc-label" class="ctrl-input" style="width:100%;margin-top:4px;" placeholder="e.g. MagicRatio" /></label>
         <label style="font-size:12px;font-weight:600;">Formula Expression<input id="cc-expr" class="ctrl-input mono" style="width:100%;margin-top:4px;" placeholder="e.g. ROCE / PE   or   (ROCE + ROE) / 2" /></label>
         <div style="display:flex;flex-wrap:wrap;gap:6px;">
           <button class="var-chip" type="button" data-ex="ROCE / PE|Magic Ratio">ROCE / PE</button>
           <button class="var-chip" type="button" data-ex="(ROCE + ROE) / 2|Avg ROC">Avg(ROCE, ROE)</button>
           <button class="var-chip" type="button" data-ex="marketCap / revenue|MCap/Sales">MCap / Sales</button>
           <button class="var-chip" type="button" data-ex="earningsYield + revGrowth|EY+Growth">EY + RevGrowth</button>
         </div>
         <div id="cc-err" class="neg" style="font-size:12px;"></div>
         <div style="display:flex;justify-content:flex-end;gap:8px;"><button id="cc-cancel" class="btn btn-sm" type="button">Cancel</button><button id="cc-add" class="btn btn-sm btn-primary" type="button">Add Column</button></div>
       </div>`,
      (body) => {
        body.querySelectorAll("button[data-ex]").forEach((b) => b.addEventListener("click", () => {
          const [expr, lbl] = b.dataset.ex.split("|"); body.querySelector("#cc-expr").value = expr; body.querySelector("#cc-label").value = lbl;
        }));
        body.querySelector("#cc-cancel").addEventListener("click", closeModal);
        body.querySelector("#cc-add").addEventListener("click", () => {
          const label = body.querySelector("#cc-label").value.trim(), expr = body.querySelector("#cc-expr").value.trim();
          if (!label || !expr) { body.querySelector("#cc-err").textContent = "Enter both a label and a formula."; return; }
          try { parseExpression(expr); } catch (err) { body.querySelector("#cc-err").textContent = err.message; return; }
          const key = `calc_${label.replace(/[^A-Za-z0-9]/g, "")}_${Date.now().toString(36).slice(-3)}`;
          state.customCols.push({ key, label, expr }); saveJson("equiscope_custom_cols", state.customCols);
          computeCustomColumns(); state.sortKey = key; state.sortDir = "desc"; sortRows(state.filtered);
          closeModal(); if (state.view === "table") renderTable(); showToast(`Added "${label}"`);
        });
      });
  }

  function openMethodologyModal() {
    openModal("Data Sources, Formulas & Caveats",
      `<h4>Unified Coverage</h4>
       <p>Combines <strong>India (NSE &amp; BSE — 5,461 stocks)</strong> and <strong>US (NYSE, NASDAQ, AMEX &amp; OTC — 7,647 stocks)</strong> into one instant in-memory universe of <strong>13,108 unique stocks</strong>. Market caps are normalized via live USD/INR FX (${state.meta?.usdInr || "93.48"}) for fair global ranking while preserving native ₹ / $ display.</p>
       <h4>Exact Formulas</h4>
       <p><code>ROCE %</code> = <code>EBIT_TTM / (Total Assets − Total Current Liabilities) × 100</code> (FY fallback; extreme &gt;±1000% denominators omitted).</p>
       <p><code>ROIC %</code> &amp; <code>ROE %</code> come directly from TradingView fundamentals. For banks &amp; NBFCs, prioritize ROE, ROA, and P/B.</p>
       <p><code>Graham Number</code> = <code>√(22.5 × EPS × BVPS)</code>. <code>Earnings Yield</code> = <code>100 / P/E</code>. <code>Composite Score (0–100)</code> weights Capital Efficiency (30%), Valuation (25%), Financial Health (20%), and Growth &amp; Margins (25%).</p>
       <h4>CLI &amp; Offline Mode</h4>
       <p>This exact web app also ships as a self-contained single-file HTML page (<code>dist/equiscope.html</code> / GitHub Pages) and a zero-dependency Python CLI tool (<code>python3 equiscope.py refresh</code>, <code>query</code>, <code>sql</code>, <code>build</code>, <code>serve</code>).</p>
       <h4>Caveats</h4>
       <p>Ultra-low P/E or triple-digit ROCE can reflect one-time gains, cyclical peaks, or thin equity bases — always check filings and liquidity. Research use only, not financial advice.</p>`);
  }

  // --- Client-Side CSV Exports (work both live and offline on GitHub Pages) ---
  function downloadCsvRows(rows, cols, filename) {
    const csvEsc = (v) => { if (v == null) return ""; const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const header = cols.map((c) => csvEsc(c.label)).join(",");
    const lines = [header];
    for (const r of rows) lines.push(cols.map((c) => csvEsc(r[c.key])).join(","));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showToast(`Exported ${rows.length.toLocaleString()} stocks`);
  }

  function exportShortlistCsv() {
    const active = getActiveColumns().filter((c) => c.key !== "company").map((c) => ({ key: c.key, label: c.label }));
    const cols = [
      { key: "symbol", label: "Symbol" }, { key: "market", label: "Market" }, { key: "ticker", label: "Ticker" },
      { key: "exchange", label: "Exchange" }, { key: "name", label: "Name" }, { key: "sector", label: "Sector" },
      { key: "industry", label: "Industry" }, { key: "tier", label: "Tier" }, { key: "currency", label: "Currency" },
      ...active,
    ];
    downloadCsvRows(state.filtered, cols, `equiscope_${state.market}_shortlist_${state.filtered.length}.csv`);
  }

  function exportFullCsv(rows, label) {
    const cols = state.fields.map((f) => ({ key: f, label: f }));
    downloadCsvRows(rows, cols, `equiscope_${label}_${rows.length}.csv`);
  }

  async function refreshAllData() {
    if (IS_STANDALONE) {
      showToast("Static snapshot — run `python3 equiscope.py refresh` to update live data", 3600);
      return;
    }
    const btn = $("btn-refresh"), icon = $("refresh-icon"), lbl = $("refresh-label");
    btn.disabled = true; icon.classList.add("spin"); lbl.textContent = "Fetching…";
    try {
      const res = await fetch("/api/refresh?market=all", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      await loadAllData();
      showToast(`Refreshed ${state.allRows.length.toLocaleString()} stocks (India + US)`);
    } catch (err) {
      showToast(`Refresh failed: ${err.message}`, 3600);
    } finally {
      btn.disabled = false; icon.classList.remove("spin"); lbl.textContent = "Refresh";
    }
  }

  function initTheme() {
    if (localStorage.getItem("equiscope_theme") === "dark") document.documentElement.classList.add("dark");
    $("btn-theme").addEventListener("click", () => {
      document.documentElement.classList.toggle("dark");
      localStorage.setItem("equiscope_theme", document.documentElement.classList.contains("dark") ? "dark" : "light");
      if (state.view === "chart") renderScatter();
    });
  }

  function initStaticWidgets() {
    if (IS_STANDALONE) {
      $("exp-offline-html").classList.add("hidden");
      $("exp-sqlite").classList.add("hidden");
      $("btn-refresh").title = "Static offline snapshot (use equiscope.py refresh to update)";
    }

    const tray = $("var-chips-tray");
    tray.innerHTML = QUICK_VARS.map(([tok, lbl]) => `<button class="var-chip" type="button" data-ins="${esc(tok)}">${esc(tok)} <span class="muted">(${esc(lbl)})</span></button>`).join("");
    tray.querySelectorAll("button[data-ins]").forEach((btn) => btn.addEventListener("click", () => {
      const inp = $("query-input"); const prefix = inp.value && !inp.value.endsWith(" ") ? " AND " : "";
      inp.value = `${inp.value}${prefix}${btn.dataset.ins} `; inp.focus();
    }));

    $("adv-grid").innerHTML = ADV_FIELDS.map((f) => `<div class="range-field"><label>${esc(f.label)}</label><div class="range-pair"><input type="number" step="any" placeholder="Min" data-adv="${esc(f.key)}" data-bound="min" /><span>to</span><input type="number" step="any" placeholder="Max" data-adv="${esc(f.key)}" data-bound="max" /></div></div>`).join("");
    $("adv-grid").querySelectorAll("input[data-adv]").forEach((inp) => inp.addEventListener("input", () => {
      const k = inp.dataset.adv, b = inp.dataset.bound;
      state.advRanges[k] = state.advRanges[k] || { min: null, max: null };
      state.advRanges[k][b] = inp.value === "" ? null : parseFloat(inp.value);
      applyAllFilters();
    }));

    const cx = $("chart-x"), cy = $("chart-y"), opts = CHART_AXES.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join("");
    cx.innerHTML = opts; cy.innerHTML = opts; cx.value = "pe"; cy.value = "roce";
    [cx, cy, $("chart-color"), $("chart-clip")].forEach((el) => el.addEventListener("change", () => { if (state.view === "chart") renderScatter(); }));
    setupScatterEvents();
  }

  function wireEvents() {
    ["all", "india", "america"].forEach((m) => $(`mkt-${m}`).addEventListener("click", () => switchMarket(m)));

    $("query-input").value = state.query;
    $("query-input").addEventListener("keydown", (e) => { if (e.key === "Enter") { state.activePreset = null; renderPresets(); applyAllFilters(); } });
    $("btn-run-query").addEventListener("click", () => { state.activePreset = null; renderPresets(); applyAllFilters(); });
    $("btn-clear-query").addEventListener("click", () => { $("query-input").value = ""; state.activePreset = "all"; renderPresets(); applyAllFilters(); });
    $("btn-save-screen").addEventListener("click", () => {
      const q = $("query-input").value.trim(); if (!q) { showToast("Enter a query first"); return; }
      const name = window.prompt("Name this screen preset:", q.slice(0, 24)); if (!name) return;
      state.savedScreens.push({ label: name.trim(), query: q }); saveJson("equiscope_saved_screens", state.savedScreens);
      state.activePreset = `saved_${state.savedScreens.length - 1}`; renderPresets(); showToast(`Saved "${name.trim()}"`);
    });

    $("btn-toggle-vars").addEventListener("click", () => {
      const hidden = $("var-chips-tray").classList.toggle("hidden");
      $("btn-toggle-vars").textContent = hidden ? "Show field variables" : "Hide field variables";
    });

    let searchTimer;
    $("search-box").addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => applyAllFilters(), 140); });
    ["filter-exchange", "filter-tier", "filter-sector", "filter-mb"].forEach((id) => $(id).addEventListener("change", () => applyAllFilters()));

    $("btn-adv-filters").addEventListener("click", () => $("adv-panel").classList.toggle("hidden"));
    $("btn-close-adv").addEventListener("click", () => $("adv-panel").classList.add("hidden"));
    $("btn-reset-adv").addEventListener("click", () => {
      state.advRanges = {}; state.flags = { excludeFin: false, posPe: false, hasRoce: false, liquid: false };
      $("adv-grid").querySelectorAll("input").forEach((i) => (i.value = ""));
      ["chk-exclude-fin", "chk-pos-pe", "chk-has-roce", "chk-liquid"].forEach((id) => ($(id).checked = false));
      applyAllFilters();
    });
    [["chk-exclude-fin", "excludeFin"], ["chk-pos-pe", "posPe"], ["chk-has-roce", "hasRoce"], ["chk-liquid", "liquid"]].forEach(([id, flag]) =>
      $(id).addEventListener("change", (e) => { state.flags[flag] = e.target.checked; applyAllFilters(); })
    );

    $("btn-watchlist").addEventListener("click", () => {
      state.watchlistOnly = !state.watchlistOnly;
      $("btn-watchlist").classList.toggle("btn-active", state.watchlistOnly);
      applyAllFilters();
    });

    $("btn-empty-reset").addEventListener("click", () => {
      if (state.loadFailed) { loadAllData(); return; }
      $("query-input").value = ""; $("search-box").value = "";
      ["filter-exchange", "filter-tier", "filter-sector", "filter-mb"].forEach((id) => ($(id).value = ""));
      state.watchlistOnly = false; $("btn-watchlist").classList.remove("btn-active");
      $("btn-reset-adv").click(); state.activePreset = "all"; renderPresets(); applyAllFilters();
    });

    $("page-size").addEventListener("change", (e) => { state.pageSize = Number(e.target.value) || 50; state.page = 1; renderTable(); });
    $("btn-prev-page").addEventListener("click", () => { state.page = Math.max(1, state.page - 1); renderTable(); });
    $("btn-next-page").addEventListener("click", () => { state.page += 1; renderTable(); });

    $("view-table").addEventListener("click", () => {
      state.view = "table"; $("view-table").classList.add("active"); $("view-table").setAttribute("aria-selected", "true");
      $("view-chart").classList.remove("active"); $("view-chart").setAttribute("aria-selected", "false");
      $("table-view").classList.remove("hidden"); $("chart-view").classList.add("hidden"); renderTable();
    });
    $("view-chart").addEventListener("click", () => {
      state.view = "chart"; $("view-chart").classList.add("active"); $("view-chart").setAttribute("aria-selected", "true");
      $("view-table").classList.remove("active"); $("view-table").setAttribute("aria-selected", "false");
      $("chart-view").classList.remove("hidden"); $("table-view").classList.add("hidden"); requestAnimationFrame(renderScatter);
    });

    $("btn-columns").addEventListener("click", openColumnsModal);
    $("btn-calc-col").addEventListener("click", openCalcColModal);
    $("btn-methodology").addEventListener("click", openMethodologyModal);
    $("btn-refresh").addEventListener("click", refreshAllData);

    $("btn-export-menu").addEventListener("click", (e) => { e.stopPropagation(); $("export-menu").classList.toggle("hidden"); });
    document.addEventListener("click", () => $("export-menu").classList.add("hidden"));
    $("exp-shortlist-csv").addEventListener("click", exportShortlistCsv);
    $("exp-full-csv").addEventListener("click", () => exportFullCsv(state.rows, state.market));
    $("exp-all-csv").addEventListener("click", () => exportFullCsv(state.allRows, "all_markets"));
    $("exp-offline-html").addEventListener("click", () => { window.location.href = "/api/download?format=html"; });
    $("exp-sqlite").addEventListener("click", () => { window.location.href = "/api/download?format=sqlite"; });

    $("d-close").addEventListener("click", closeDrawer);
    $("drawer-backdrop").addEventListener("click", (e) => { if (e.target === $("drawer-backdrop")) closeDrawer(); });
    $("modal-close").addEventListener("click", closeModal);
    $("modal-backdrop").addEventListener("click", (e) => { if (e.target === $("modal-backdrop")) closeModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeDrawer(); closeModal(); } });
    window.addEventListener("resize", () => { if (state.view === "chart") renderScatter(); });
  }

  initTheme();
  initStaticWidgets();
  wireEvents();
  loadAllData();
})();
