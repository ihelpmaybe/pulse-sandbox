# OpenBB provider pack (C4)

Second tiny pack beside desk snapshots — **Apache-2.0** when published.

- Pin versions in `worker/pyproject.toml` — no silent float (`no-silent-updates`).
- Trust: record content hash + generator version on every export (`packHash.ts`).
- Default: **no** unsigned remote code — localhost worker only.

Provider namespace target: `obb.pulse` (OHLCV + HEX reads aligned with `tapeFeed` / `hexChartFeed`).

Shipped stub: `obb.pulse.bridge_dex_quotes` — read-only bridge/DEX quote planning index (`bridge-dex-quotes` worker table). Live quotes remain on desk modules; OpenBB never signs.

For a new research table, first check whether an OpenBB provider already returns the required fields. Keep the provider dependency in the optional worker. Map its result to the desk table's columns and rows, and carry the provider name, chain and observation time in provenance. If a provider requires credentials or a paid feed, surface that requirement before fetching. The current worker advertises health and table discovery; the provider namespace above is planned.
