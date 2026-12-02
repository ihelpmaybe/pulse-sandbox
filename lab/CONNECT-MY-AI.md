# Connect my AI (iron box)

Desk + worker for **equal-install** locals. Vault PulseChain MCP stays separate for deep RO research.

## Worker URL

`http://127.0.0.1:8766` — allowlisted in `src/lib/workerClient.ts` (localhost / LAN only).

Vite dev proxy: `/worker-api` → worker port (`vite.config.ts`).

## Schema catalog

`schemas/` — walk pack, provenance, desk snapshot strips.

## Policy (G11)

- MCP tool manifest is **allowlisted** — no `sendTx` / broadcast from agent tools.
- MD writes only under `reports/` (`src/lib/reportsAllowlist.ts`).
- Agent may read desk export JSON — never silent-sign.

See `lab/TODO-LIBRARY.md` E3 + G2.