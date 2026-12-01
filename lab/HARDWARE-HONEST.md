# Hardware honest · Pulse sandbox lab

Standing rules for this desk (WAVE 100 · items 41–48 · WAVE 200 · 61–70).

## Real stack only

- Signing spine: `@trezor/connect-web` → Suite Desktop (WS `:21335` + HTTP `/status` via proxy) → device.
- Probes: `GET /trezor-suite` (status-first), `GET /trezor-bridge` (`:21325`). Shown plainly on the Suite module.
- No soft seed, no fake “hardware” in the Lab HD path.

## Lab HD (software test)

- **Lab HD** = pasted or Anvil-style test address. Quotes, gas estimates, and **clear-sign preview** by default.
- Lab copy must **not** claim Trezor, hardware wallet, or device signing.
- **Anvil sim broadcast** (Test HD only): when RPC is `http://127.0.0.1:8545` **and** address is Anvil account #0 (`0xf39F…2266`), desk may broadcast via Foundry’s well-known local key. Label is always **Anvil sim / Test HD** — never Trezor.
- Real-device broadcast / `ethereumSignTransaction` runs only when desk `addressSource === "trezor"` from the Wallet module (Connect export).
- Suite allowlist: Connect manifest uses `email: pulse-sandbox@localhost` and the desk `appUrl` origin — allow that app in Trezor Suite when prompted.
- Receive / QR on the Trezor wallet card is **Connect-only**; Practice / browser addresses stay warn-only (not cold receive).

## Clear-sign preview

- PulseX Router02, Piteas, and **PulseX LP** panels build calldata first, show **Clear-sign preview** (to, value, selector, byte length), then sign on device — no “try on mainnet” nag.
- Footer is **Lab / inject / device** (`confirmCopy.clearSignFooter` + `deskBroadcastHint`): Lab on Pulse → practice preview until Network is local Anvil; Anvil + Practice #0 → sim broadcast; inject → browser wallet; Connect → sign on device.

## LP preview rule

- Lab HD on PulseX LP = **preview only** (calldata + clear-sign face). Never broadcast as hardware / Trezor.
- Add-liquidity / approve broadcast runs only when `addressSource === "trezor"` from the Wallet module.
- Token symbols belong in preview labels; Lab never claims a device confirmed the LP.

## Piteas preview rule

- Lab HD on Piteas = **quote + clear-sign preview only** (aggregator calldata via `/piteas-prepare`). No broadcast from Lab path.
- Swap broadcast runs only when `addressSource === "trezor"` from the Wallet module (Connect → device).
- Face copy: “Lab HD · quoted · preview path” — never Trezor, hardware wallet, or device signing.
- `ClearSignTxSummary` footer: same Lab / inject / device lines as above (not a hard “never broadcast” when Anvil sim is armed).

## Perch handoff

- Open Perch with `?address=` when the desk already has an address (hardware or lab), so Perch can prefill watch context.
- No `rpc` query param — Perch module does not document one; do not invent.

## Audit surfaces

| Surface | Honest label |
|--------|----------------|
| Lab address bar | Software test address |
| Desk strip (lab chip) | software test · not hardware |
| Trade / LP panels (lab) | Quote / preview only |
| Wallet module | Trezor device via Connect |
| Suite module | Suite + Bridge probe rows |

Desk boundaries and local gates: `CONTRIBUTING.md` (links here for hardware honesty).

Update this note when probe paths or Lab law changes.
