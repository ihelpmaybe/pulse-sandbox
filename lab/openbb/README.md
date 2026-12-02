# OpenBB provider pack (C4)

Second tiny pack beside desk snapshots — **Apache-2.0** when published.

- Pin versions in `worker/pyproject.toml` — no silent float (`no-silent-updates`).
- Trust: record content hash + generator version on every export (`packHash.ts`).
- Default: **no** unsigned remote code — localhost worker only.

Provider namespace target: `obb.pulse` (OHLCV + HEX reads aligned with `tapeFeed` / `hexChartFeed`).