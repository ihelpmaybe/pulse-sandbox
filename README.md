# Pulse Sandbox

PulseChain modular desk. It opens empty. Paste an RPC in the top corner. Quotes and reads stay on this machine until you choose to sign.

Alpha demo (static): [https://ihelpmaybe.github.io/pulse-sandbox/](https://ihelpmaybe.github.io/pulse-sandbox/). Not financial advice. Not official PulseChain.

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

Run `npm run tape:pack` to build the portable markets board and its SHA-256 file in `release/`. Extract the zip and start `Open-Markets.cmd` on Windows.

Phone receive: the top bar keeps a short address. The full address and QR are on the Trezor Wallet card.

The same dev server serves **Pulse Tape**, the unofficial [markets board](http://127.0.0.1:5179/tape.html). Select **Desk** in its header to return to the canvas. The separate PulseChain.com match/beat track is under [lab/clone](./lab/clone/STATUS.md) — not another name for Pulse Tape.

| Command | What |
| --- | --- |
| `npm run dev` | Desk on `127.0.0.1:5179` |
| `npm run build` | Typecheck and production bundle |
| `npm run desk:pack` | Zip under `release/` plus a sha256 |
| `npm run typecheck` | Types only |

Nothing updates itself. An “Update available” chip waits for a click. See [lab/UPDATES.md](./lab/UPDATES.md).

## Work

One hundred and sixteen sittings, in order. One block is a session. Done means the desk behaves that way.

1. **Earn cards point with the money.** Liquid Loans, PHIAT, Hedron, Icosa, Maximus, PHUX, PHAME, Powercity. Each card has a real contract. A wallet on the desk gets an arrow along the last token move, with the coin name. A dragged arrow stays where it was put.
2. **A swap arrow shows the coin that came back.** PulseX and 9mm currently see what touched the router. The coin you receive usually leaves the pool. The arrow and the label follow that coin.
3. **Piteas follows the last quote.** It picks a new contract every trade. The card remembers that router and the arrow uses it until the next quote.
4. **9mm V3 swap stays on the desk.** Quote and one clear-sign exact-in. LP and limits stay off the desk until that swap is real.
5. **Send follows the last payment.** Trezor, Send, and Receive use the two addresses. The arrow points the way the last token moved and names the coin.
6. **A vault is a deposit.** If Receive is marked vault or contract, the clear-sign is that deposit. A normal wallet still gets a plain send.
7. **Grid uses a live price.** Next buy and next sell in coin amounts from PulseX. Still plan-only. No signature.
8. **Fee map tells a live quote from a story.** A stamped DEX quote is live. ProveX and CEX doors with no chain read are marked story. No invented fee.
9. **One RPC.** The corner paste box is the desk endpoint. The lite RPC card reads that same one and does not keep a second.
10. **The release zip matches this desk.** Zip built from current source (`npm run desk:pack`). The static alpha demo on GitHub Pages mirrors `dist/` when published.
11. **Bridge claim is a clear-sign.** From the bridge card, a finished ETH to Pulse message can be claimed without pasting signatures as the main path.
12. **Revoke shows this wallet’s spenders.** Non-zero PulseX, 9mm, bridge, and HEX allowances. Clear-sign the revoke. Do not finish it on another site.
13. **HEX arrow matches the stake.** Toward HEX when the last move locked HEX. Back to the wallet when HEX paid out. Label stays HEX.
14. **Bag and Wallet Watch are one wallet.** The desk address drives both. An override is labeled. After refresh, the same coins show on both.
15. **Path lines stay a path.** ProveX, Coinbase, and Coast have no single contract. Those arrows keep a path label and never get flipped by a chain read.
16. **PulseX LP on the desk.** Clear-sign add and remove for one pair. The arrow shows the LP token between the wallet and the pair.
17. **A PLS send says the amount and the destination.** The clear-sign shows PLS, the amount, and the middle of the address before confirm.
18. **A token send names the coin.** Symbol, amount, and decimals are on the clear-sign. A missing symbol shows the short address, not a blank.
19. **An approval says who and how much.** The spender is named. Unlimited is labeled unlimited. An exact amount is shown in coins.
20. **Dust in history cannot be copied as the destination.** Inbound dust is marked. Copy-as-to stays blocked for that row.
21. **A lookalike address needs the middle digits.** Confirm stays off until those digits are typed. The check is the middle, not the first and last four only.
22. **Receive QR names the chain.** The full address, the chain, and the QR are on the Trezor card. The top bar stays short.
23. **Trezor address matches the desk.** After Get address, the desk address is that address. A second click does not rotate it.
24. **Only the real device is called Trezor.** Suite and the device path use that name. A software key is labeled demo, never Trezor.
25. **Arming a chain asks the wallet.** Ethereum and Pulse both prompt when a browser wallet is connected. A dismissed prompt is shown, not ignored.
26. **Disconnect clears the address.** Arrows that needed that wallet drop. Cards do not keep signing as the old address.
27. **HEX stakes for this wallet are listed.** Each stake is its own row: amount, days, and end. They are not collapsed into one number.
28. **stakeStart says the days and the HEX.** The clear-sign shows both before confirm. The card does not hide the length.
29. **stakeEnd says which stake.** The row you picked is the one in the clear-sign. A different stake cannot be substituted.
30. **HEX share rate and day are on the card.** Both come from the HEX contract on the desk RPC. A failed read says so.
31. **Stake length is explained in days.** Longer and shorter are plain. No share-rate lecture on the face.
32. **End-stake shows the payout before you sign.** HEX out is an estimate labeled as an estimate. The sign still names the stake.
33. **HEX price matches the tape.** The card and the markets page use the same price source. If that source is down, both say down.
34. **A second HEX stake does not replace the first.** Adding a stake keeps the older rows. Ending one removes only that row.
35. **PulseX exact-out is a quote.** You set the coin you want to receive. The quote shows the coin you must sell. The clear-sign matches that direction.
36. **Fee-on-transfer uses the supporting swap.** The checkbox switches the router call. Off stays the normal swap. The clear-sign says which one.
37. **Slippage is coins, not only a percent.** The face shows how many coins of the output you might lose at the chosen slippage.
38. **A stale quote is labeled stale.** Changing the amount or the coins clears the old quote. The sign button waits for a fresh one.
39. **The PulseX clear-sign names both coins.** Sold coin, bought coin, minimum received. Those three match the quote on the card.
40. **A failed PulseX quote says why.** No route, no liquidity, and RPC down are different lines. The button is not a silent no-op.
41. **PulseX V1 is labeled V1.** A V1 link never wears the V2 router name. The desk swap stays V2.
42. **Minimum received on the sign matches the quote.** If the quote moves before sign, the card asks for a new quote instead of signing the old minimum.
43. **9mm V2 exact-out is a quote.** Same rule as PulseX: amount out, amount in, clear-sign matches. V3 is a separate sitting.
44. **9mm says V2 or V3 on the face.** The route you are signing is the route printed. A V2 sign cannot be labeled V3.
45. **Piteas shows the hops.** The quote lists the venues in the route. A one-hop and a three-hop do not look the same.
46. **Piteas clear-sign matches the quoted output.** Minimum received is the quote’s number. A new quote replaces it.
47. **A dead aggregator says why.** Timeout, no route, and a bad pair are different. The card does not invent a backup price.
48. **Fee Map ignores a quote from the wrong venue.** A PulseX stamp does not fill the 9mm row. A Piteas stamp does not fill PulseX.
49. **The bridge fee is shown before the send.** ETH to Pulse shows the fee in the asset you are bridging. No fee means the line says unknown, not zero.
50. **Pulse to ETH is its own direction.** Its fee, its button, and its clear-sign are not the ETH to Pulse ones.
51. **Pending bridge messages sit on the card.** Each message shows asset, amount, and whether it can be claimed yet.
52. **Claim is only offered when the message is ready.** A pending message has no confirm. A ready message has a clear-sign.
53. **The wrong chain blocks the bridge confirm.** ETH to Pulse does not confirm while the desk is on Pulse. Pulse to ETH does not confirm while the desk is on Ethereum.
54. **A bridged token uses its bridged name.** eUSDC is not called USDC with no qualifier. The address is on the clear-sign.
55. **Claim gas is estimated.** The clear-sign shows the gas estimate. A failed estimate is shown. It does not block reading the message.
56. **A stuck message says what is missing.** Signatures, the other chain, or a wait. One of those, not a generic error.
57. **Liquid Loans open is a clear-sign.** Collateral in and debt out are both on the sign. The card shows the ratio that would result.
58. **Add collateral is its own sign.** The amount of collateral is the amount on the sign. Debt does not change in that sign.
59. **Draw debt is its own sign.** The debt amount is on the sign. Collateral does not change in that sign.
60. **Repay is its own sign.** The repay amount and the token are on the sign. A full repay is labeled full.
61. **Close trove is its own sign.** The sign says close. It is not a repay with a different label.
62. **Collateral ratio is on the Liquid Loans face.** It comes from the contract. A failed read is a failed read.
63. **Liquidation price is on the face.** One number, the collateral it refers to, and the debt. No second hidden price.
64. **The Liquid Loans arrow follows the collateral token.** Last move between the wallet and the trove contract sets the direction and the coin name.
65. **Phiat shows the position before any sign.** Collateral, debt, and health if the contract exposes them. Actions that are not built stay off the button.
66. **A Phiat action that exists is a clear-sign.** Anything not built stays a labeled door. The door does not look like a sign button.
67. **Hedron lists this wallet’s HSI.** Each HSI is a row. Mint and stake are not the same button.
68. **Hedron mint is labeled mint.** The clear-sign says mint and the HEX or amount involved. It is not labeled stake.
69. **Icosa shows this wallet’s stake.** Amount and end, from the contract. An empty wallet says none.
70. **Icosa end is its own clear-sign.** The stake you picked is the stake on the sign.
71. **Maximus shows pool balances.** TEAM and the other pools on the card are separate rows. A zero row can hide.
72. **Maximus deposit and withdraw are different signs.** The sign says which. The pool name is on it.
73. **PHUX join is a clear-sign.** The USDC and WPLS amounts are on the sign. The pool is named.
74. **PHUX exit is a clear-sign.** The LP amount in and the coins out are on the sign. Join is not reused for exit.
75. **PHAME shows the position.** Whatever the contract reports for this wallet is on the face before a sign exists.
76. **Powercity earn and flex are two balances.** They are not one summed number. Each can be zero.
77. **Powercity deposit is a clear-sign.** Earn or flex is named. The token and amount are on the sign.
78. **Powercity withdraw is a clear-sign.** The side and the amount are on the sign. Deposit is not reused.
79. **The coins list follows the desk chain.** Pulse coins on Pulse. They do not stay on screen after you arm Ethereum.
80. **Zero balances can be hidden.** The switch is on the wallet card. Hidden means hidden on that card only.
81. **The price source is named.** 9mm, the other DEX source, or auto. Auto says which one answered.
82. **A missing price is blank.** It is not shown as zero dollars. The row still shows the coin amount.
83. **The bag total is the sum of the rows.** Rounded display can differ by a cent. A larger gap is a bug.
84. **A token with no symbol shows the short address.** It does not show TOKEN for everything unknown.
85. **Spam tokens stay off the face until asked.** Dust and known junk are behind a show-all. The default face is the real bag.
86. **Refresh keeps an override.** A card with its own address does not jump back to the desk address on refresh.
87. **The corner RPC shows a chain match.** The chain id from the endpoint must be the desk chain. A mismatch is red and says the id it got.
88. **A healthy RPC shows the block.** Block number sits by the corner status. It does not replace the chain check.
89. **A dead RPC says down.** It stops spinning. The last error is one line.
90. **Custom RPCs stay saved.** The list keeps the ones you pasted, up to the cap. A duplicate does not add a second row.
91. **A public http RPC is refused.** http is only for this machine or the LAN. https is the remote path.
92. **Arm Ethereum is chain 1.** The desk chain, the RPC, and the wallet prompt all say Ethereum. Pulse quotes stop.
93. **Back to Pulse is chain 369.** The desk, the RPC, and the wallet prompt all say PulseChain. Pulse quotes run again.
94. **Quotes do not run off Pulse home.** PulseX, 9mm, and Piteas say they need Pulse. They do not quote Ethereum by accident.
95. **A new open stays empty.** Reload does not put the old pile of cards back. A map you built still reloads.
96. **Save keeps a dragged arrow.** Reload restores cards, lines, and the ends you moved by hand.
97. **Export and import round-trip.** The file you export is the map you import. Address, RPC, and arrows included.
98. **Tidy keeps every card on screen.** Nothing is placed on a negative coordinate you cannot pan to. Arrows still meet the cards.
99. **Deleting a card deletes its arrows.** No line remains that points at nothing.
100. **Adding a card brings it into view.** The new card is on screen. The rest of the map is not thrown away.
101. **Two drops do not land on the same spot.** The second card is offset from the first. You can grab both.
102. **Far zoom hides the small labels.** Coin names and path labels disappear before they turn into a smear. The line stays.
103. **Tidy does not undo a dragged arrow.** The ends you chose stay. Only the line’s side updates so it still meets the cards.
104. **A dragged arrow survives a new card.** Adding a module does not snap that arrow back to the automatic pair.
105. **The arrow tip is easy to grab.** The hit area is wide enough for the gold line. You do not have to hit the stroke exactly.
106. **A deleted card cannot be an arrow end.** The line is removed in the same step as the card.
107. **A path label and a coin label do not stack.** A money arrow shows the coin. A path arrow shows the path. Not both on one line.
108. **An arrow between the same address is not drawn.** A card pointing at itself is dropped.
109. **ProveX fee is the documented fee.** It is marked story. A live read, if it exists, replaces the story and is marked live.
110. **Each ProveX rail is named.** Zelle, Venmo, Cash App, Revolut, Wise, Monzo, Mercado Pago. The active one is the one on the card.
111. **Coinbase is a door.** No fake quote. The card says it opens the site.
112. **Kraken is a door.** No fake quote. The card says it opens the site.
113. **Coast is a door.** No invented Pulse quote. The card says it opens the site.
114. **Liberty is live only when a quote returns.** A number on the card came from Liberty. A failure is a failure, not a cached success.
115. **ChangeNOW and Rubic stay doors until they quote.** A door does not wear a live badge. A real quote can promote that card later.
116. **The route optimizer uses stamped quotes only.** It does not invent a hop. If a stamp is missing, that hop says missing.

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
