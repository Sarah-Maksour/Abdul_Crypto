# Project memory

## Product intent & audience

- Next.js cryptocurrency trading analysis dashboard with real-time candlestick analysis, trend classification (Bullish/Bearish/Sideways), and Telegram alert integration.
- Target audience: active crypto traders needing early momentum/breakout alerts and clear trend direction, with Arabic-language Telegram signals.
- Scans up to 100 active USDT perpetual altcoins (volatile, high-volume) rather than majors.

## Brand personality & voice

- Alert messaging in Arabic, structured trading-signal format with emoji markers (🟢/🔴, 💵, 🎯, ✅, 🛑) — direct, professional, trader-focused.

## Visual design & UX direction

- Dashboard UI with bias/trend chips and pattern strips; styling and layout must not be touched when making targeted logic changes.
- Server provides per-coin trend state via `FuturesSignal` type; client renders it directly rather than recomputing.
- Direction-aware UI coloring convention: confluence/bias indicators switch red (bearish, "توافق هابط" via `.consensus-down`) and green (bullish, "توافق صاعد" via `.consensus-up`) with neutral styling below alignment threshold — never static green on bearish data.
- Top alert banner and the coin card must never contradict: when an active alert's coin is selected, the card's direction chip (icon, "اتجاه صاعد/هابط" wording, color), bias score, indicator strip wording, and consensus coloring derive from the alert itself; fallback to own signal when no alert active.
- Alerts are visual-only (in-app banner + Telegram); all alert sound effects (Web Audio beeps, audio elements, chimes) are muted — do not reintroduce audio triggers.
- General rule reinforced by user: early-momentum alert wording/emoji must always match evaluated bias/confluence — never a short-term bounce against the setup; fallback to bounce direction only when no evaluated signal exists.

## Decisions, constraints & rationale

- `.bolt/prompt` is authoritative for global instructions (currently empty).
- Deployment expects `package.json` at root `/home/project/package.json`; recurring issue: files nested in `project/` subfolder must be moved to root.
- TypeScript strict: unused variables fail builds; cleanup required after refactors.
- Scan universe: up to 100 USDT perp alts ranked by volatility + volume (min 24h volume 1,000,000 USDT); excluded: BTC, ETH, SOL, XAUT, plus non-crypto tickers (NVDA, TSLA, AAPL, MSFT, META, AMZN, GOOGL, COIN, MSTR, SPX, NDX). Ticker-based universe filter on client.
- Polling is 15s; scanner panel text must match ("كل 15 ثانية") — keep UI copy in sync with polling intervals.
- Scanner API caps at 5 symbols/request; batch route rotates chunks of 5 every 5s tick (full universe ~100s cycle, strongest movers first).
- Alert trigger: Bias/Trend ≥4/5 AND Confluence ≥4/5, Bullish (صاعد بقوة) and Bearish (هابط بقوة) equally; direction from server bias sign so bearish is never filtered.
- Trend classification: ≥2/3 direction votes AND ADX ≥20 (price vs VWAP, EMA21 vs EMA50, RSI 60/40). Explicit Bearish state prevents downtrends misclassified as Sideways.
- Confluence (x/5) is direction-aware in batch route: negative bias flips three votes to bearish conditions; non-directional votes (ADX ≥ 25, volume ratio ≥ 1.2) count either way.
- `IndicatorStrip` consensus badge counts bullish/bearish aligned chips separately (`bullishAligned`/`bearishAligned`, `consensusBearish`) with conditional label + `.consensus-up`/`.consensus-down` classes.
- Message format: structured Arabic signal — pair, direction, candle pattern, liquidity/volume summary, price, Entry, TP, SL, detection age, Abu Dhabi time. Entry/TP/SL formulas unchanged.
- Dedup resets when a coin drops below threshold; per-coin 5-min cooldown while qualified.
- Telegram bot credentials/webhook must not be modified; safe contract parsing kept unchanged.
- Early-momentum Telegram alert ("تنبيه زخم مبكر") in `components/trade-dashboard.tsx`: direction label + emoji (🟢/bullish vs 🔴/bearish) now derived from the coin's evaluated bias/confluence signal, not `candidate.direction` (short-term bounce). Symbol, price, 24h/short-term change, timestamp, and all formulas unchanged. User demanded strict scope isolation for this fix.

## Open questions & assumptions

- Unknown: exact deployment platform, full feature inventory beyond scanner/alerts/dashboard.
- Assumption: indicator thresholds in code are source of truth; user may fine-tune later.
- Assumption: 15s polling and ~100s full-universe cycle are acceptable; user may request faster cycles.
- Assumption: stock/commodity perp tickers appearing in API results motivated the expanded exclusion list; more tickers may need adding later.