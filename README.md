# Pulse Sandbox

Private PulseChain desk. It opens empty. Paste an RPC in the top corner. Quotes and reads stay on this machine until you choose to sign.

Proprietary. All rights reserved. See [LICENSE](./LICENSE).

## Run

```bash
git clone https://github.com/ihelpmaybe/pulse-sandbox.git
cd pulse-sandbox
npm install
npm run dev
```

Open [http://127.0.0.1:5179/](http://127.0.0.1:5179/).

Windows zip: [START-HERE.md](./START-HERE.md), then [INSTALL.md](./INSTALL.md).

Phone receive: the top bar keeps a short address. The full address and QR are on the Trezor Wallet card.

Markets page: [http://127.0.0.1:5179/tape.html](http://127.0.0.1:5179/tape.html). Longer clone notes: [lab/clone/BACKLOG.md](./lab/clone/BACKLOG.md).

| Command | What |
| --- | --- |
| `npm run dev` | Desk on `127.0.0.1:5179` |
| `npm run build` | Typecheck and production bundle |
| `npm run desk:pack` | Zip under `release/` plus a sha256 |
| `npm run typecheck` | Types only |

Nothing updates itself. An “Update available” chip waits for a click. See [lab/UPDATES.md](./lab/UPDATES.md).

## Work

Sixteen sittings, in order. One block is a session. Done means the desk behaves that way.

1. **Earn cards follow the money.** Liquid Loans, PHIAT, Hedron, Icosa, Maximus, PHUX, PHAME, Powercity. Pin the contract. A wallet on the desk gets an arrow along the last token move, with the coin name. A dragged arrow stays put.
2. **A swap arrow shows the coin that came back.** PulseX and 9mm currently see what touched the router. The received coin usually leaves the pool. The arrow follows that coin.
3. **Piteas follows the last quote.** It picks a new contract every trade. The card remembers that router until the next quote.
4. **9mm V3 stays on the desk.** Quote and one clear-sign exact-in. LP and limits wait until that swap is real.
5. **Send follows the last payment.** Trezor, Send, and Receive use the two addresses. The arrow points the way the last token moved.
6. **A vault is a deposit.** If Receive is marked vault or contract, the clear-sign is that deposit. A normal wallet still gets a plain send.
7. **Grid uses a live price.** Next buy and next sell in coin amounts from PulseX. Still no signature.
8. **Fee map separates live from story.** A stamped DEX quote is live. ProveX and CEX doors with no chain read are story. No invented fee.
9. **One RPC.** The corner paste box is the desk endpoint. The other card reads that same one.
10. **The private release matches this desk.** Zip from current source, on the private release. Leave the public demo alone unless asked.
11. **Bridge claim is a clear-sign.** A finished ETH→Pulse message can be claimed from the bridge card without pasting signatures as the main path.
12. **Revoke lists this wallet’s spenders.** Non-zero PulseX, 9mm, bridge, and HEX allowances. Clear-sign the revoke here.
13. **HEX arrow matches the stake.** Toward HEX when the last move locked HEX. Back to the wallet when it paid out.
14. **Bag and Wallet Watch are one wallet.** The desk address drives both. An override is labeled. Refresh shows the same coins.
15. **Path lines stay a path.** ProveX, Coinbase, and Coast have no single contract. A chain read never flips those arrows.
16. **PulseX LP on the desk.** Clear-sign add and remove for one pair. The arrow shows the LP token.

Same list, same order: [lab/walks/HOURS.md](./lab/walks/HOURS.md).

## On the desk

- Shelf badges: **live** is a real chain or API path. **door** opens a site. **local** needs a process on this PC.
- Drag an arrow by the tip onto a dot. That move sticks.
- A line between two real addresses follows the last token that moved. The coin name sits on the line.
- Lab HD addresses are not hardware wallets.
- Do not broadcast unless you mean to.

## Layout

- `src/` — desk, modules, chain adapters
- `lab/` — notes and the work list
- `vite-rpc-proxy.ts` — dev RPC and quote proxy
- `scripts/serve-desk.ps1` — zip server, no Node
