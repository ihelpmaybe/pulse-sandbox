# Connect my AI (iron box)

Desk + worker for **equal-install** locals. Vault PulseChain MCP stays separate for deep RO research.

## Worker URL

Open the desk normally when the worker or MCP is offline. The canvas, saved desks,
and RPC-backed modules run independently. Start the worker when you need its research
tables. A failed health check leaves those tables unavailable until the worker returns.

`http://127.0.0.1:8766` — allowlisted in `src/lib/workerClient.ts` (localhost / LAN only).

Vite dev proxy: `/worker-api` → worker port (`vite.config.ts`).

## Schema catalog

`schemas/` — walk pack, provenance, desk snapshot strips.

## Policy (G11)

- The local worker lists its commands at `GET /commands`. The list contains
  `health` and `list_tables`. The worker exposes no signing or broadcast handler.
- Wallet private keys stay with the signer. The Desk MCP interface accepts no wallet seed or signing key. Trezor signs on the hardware device. Lab HD uses a local software signer. Never include a seed phrase or
  private key in a desk export, report, walk proposal, or agent prompt.
- An agent can audit a desk export, draft a Markdown report, or propose a walk.
  The user reviews each proposed transaction on the desk and authorizes it with their signer.
- Give the agent a desk export JSON to audit. To save its findings or a proposed walk,
  pipe the Markdown into `node scripts/write-desk-report.mjs walk-proposal.md`.
  The writer creates `reports/walk-proposal.md` and rejects an existing filename.
  Review the proposal before performing its steps on the desk.

Any future signing assistance requires an explicit user opt-in. Each proposed
transaction still opens the Desk clear-sign preview and requires a separate human
confirmation. Connecting a worker grants research access only.

See `lab/TODO-LIBRARY.md` E3 + G2.
