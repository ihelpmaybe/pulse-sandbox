# OBS — hygiene costume grep vs honest Lab gate

**When:** 2026-12-07 observe wave (Obs-1)
**Severity:** broke for `npm run hygiene` · not a product costume

## Mechanism

`src/lab/signDeskTx.ts` ~L89 comment: `Lab HD never routes through Connect / Trezor` — runtime correctly routes `addressSource === "lab"` to Anvil sim only. Hygiene don't-pretend grep still ERROR on Lab.*Trezor co-occurrence.

## Fix shape

Reword the comment (or whitelist that line) so hygiene exits 0 without weakening the Lab≠Connect gate.
