# Project memory

## Product intent & audience

- Next.js cryptocurrency trading analysis dashboard with real-time candlestick analysis, trend classification (Bullish/Bearish/Sideways), and Telegram alert integration.
- Target audience: active crypto traders needing early momentum/breakout alerts and clear trend direction, with Arabic-language Telegram signals.
- Scans up to 100 active USDT perpetual altcoins (volatile, high-volume) rather than majors.

## Brand personality & voice

- Alert messaging in Arabic, structured trading-signal format with emoji markers (🟢/🔴, 💵, 🎯, ✅, 🛑) — direct, professional, trader-focused.

## Visual design & UX direction

- Dashboard UI with bias/trend chips and pattern strips; styling and layout must not be touched when making targeted logic changes.
- Server provides per-coin trend state via `FuturesSignal` type; client renders it directly rather than recomputing — alerts must read live dashboard state at evaluation time so they never contradict the UI card.

## Decisions, constraints & rationale

- `.bolt/prompt` is authoritative for global instructions (currently empty).
- Deployment environment expects `package.json` at root `/home/project/package.json`; recurring issue: files nested in `project/` subfolder must be moved to root.
- TypeScript strict: unused variables fail builds; cleanup required after refactors.
- Scan universe: up to 100 USDT perp alts ranked by volatility + volume (min 24h volume 1,000,000 USDT); BTC, ETH, SOL, and commodity pairs (XAUT) explicitly excluded. Ticker-based universe filter on client.
- Scanner API caps at 5 symbols/request; new batch route rotates chunks of 5 every 5s tick (full universe ~100s cycle, strongest movers first).
- Alert trigger: Bias/Trend ≥4/5 AND Confluence ≥4/5, for both Bullish (صاعد بقوة) and Bearish (هابط بقوة) equally; direction from server bias sign so bearish is never filtered.
- Trend classification: ≥2/3 direction votes AND ADX ≥20 (votes: price vs VWAP, EMA21 vs EMA50, RSI 60/40). Explicit Bearish state prevents downtrends misclassified as Sideways.
- Message format: structured Arabic signal — coin pair, direction, candle pattern, liquidity/volume summary, current price, Entry, TP, SL, detection age, Abu Dhabi time. Entry/TP/SL formulas unchanged from original.
- Polling: market data/prices every 5s (was 10s); immediate scan on load and manual refresh; dedup resets when a coin drops below threshold (per-coin 5-min cooldown applies while it stays qualified).
- Telegram bot credentials/webhook must not be modified during logic updates.
- Safe contract parsing kept unchanged.

## Open questions & assumptions

- Unknown: exact deployment platform, full feature inventory beyond scanner/alerts/dashboard.
- Assumption: indicator thresholds in code are source of truth; user may fine-tune later.
- Assumption: 5s polling and ~100s full-universe cycle are acceptable to user; may request faster cycles.