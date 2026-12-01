# Project memory

## Product intent & audience

- Next.js cryptocurrency trading analysis dashboard with real-time candlestick analysis, trend classification (Bullish/Bearish/Sideways), and Telegram alert integration.
- Scans multiple coins (futures signals) using server-side indicator computation; dashboard displays trend/bias status and pattern strips per coin.
- Target audience: active crypto traders needing early momentum/breakout alerts and clear trend direction.

## Brand personality & voice

- Not yet inferred from project context.

## Visual design & UX direction

- Dashboard UI with bias/trend chips and pattern strips; styling and layout must not be touched when making targeted logic changes.
- Server provides per-coin trend state via `FuturesSignal` type; client renders it directly rather than recomputing.
- Responsive behavior and accessibility details not yet inferred.

## Decisions, constraints & rationale

- `.bolt/prompt` is authoritative for global instructions (currently empty).
- Deployment environment expects `package.json` at root path `/home/project/package.json`.
- Recurring issue: project files nested inside a `project/` subfolder instead of root; fix = move files up to root. Has occurred multiple times.
- TypeScript strict enough that unused variables cause build failures; cleanup required after refactors.
- Early momentum alerts triggered before candle close via existing candidates pipeline (refreshed every ~10s), with per-coin 5-min cooldown to prevent duplicate spam.
- Explicit Bearish trend state added alongside Bullish/Sideways to prevent downtrends being misclassified as Sideways.
- Trend classification: ≥2/3 direction votes AND ADX ≥20; votes from price vs VWAP, EMA stack (EMA21 vs EMA50), and RSI thresholds (60 bull / 40 bear).
- Confirmed opportunity alert: Bias/Trend ≥4/5 AND Confluence 5/5; confluence uses direction-aware RSI, ADX ≥25, volumeRatio ≥1.2.
- Telegram bot credentials and webhook setup must not be modified during logic updates.

## Open questions & assumptions

- Unknown: exact deployment platform, full feature inventory beyond scanner/alerts/dashboard.
- Assumption: thresholds documented in code are the current source of truth; user may fine-tune later.
- Assumption: early momentum detection relies on existing candidates pipeline infrastructure (rolling price window).