# Add a desk module

## Try a local module

Run `npm run module:new -- my-guide plan reference "My guide"` (slug, shelf group, subgroup, label) to create a local shelf row backed by the example door panel. To write the row by hand, create `src/modules/dev-local/my-guide.desk.ts` with a default shelf row export:

```ts
import { exampleDoor } from "../exampleDoor";

export default exampleDoor("entry-my-guide", "My guide");
```

Run `npm run dev`, open Modules → Plan → Lookups, and add **My guide**. Its card opens this guide. Use a unique, stable ID and an existing registered node kind. This folder is Git-ignored and only loaded by the development server. Local TypeScript runs as desk code, so use source you have reviewed.

## Try a clear-sign write module

Run `npm run module:new -- --clear-sign my-send wallet move "My send"`. In the development desk, add **My send** from the Wallet group. The generated row declares signing capability and pulls the sender and receiver cards onto the canvas. It uses the registered Send panel, which starts with an empty amount. The panel prepares one transfer for review. Preview and Cancel let you inspect and discard a prepared transfer before confirmation.

## Register a module for release

1. Open `src/modules/registryShelf.ts`. Copy the `exampleDoor("entry-module-example", "Example module")` row and give the copy a unique `entry-` ID and label. The prefix supplies the door grade. The factory builds a removable, read-only canvas card.
2. Run `npm run typecheck`, then `npm run dev`. In the desk shelf, expand Plan → Lookups and add your module. Check its label, door badge and guide link. Save and reopen the desk to check that the same ID resolves.
3. To supply your own content, copy `src/modules/exampleDoor.tsx`, replace the guide link with your documented destination, and rename its component and factory. Give the new panel a unique kind in `src/modules/registryTypes.ts`, use that kind for both the row and node type, then register the component under that key in `src/desk/nodeTypes.ts`. Import your factory in the shelf row.

Keep the ID stable across releases. Keep the door grade while the module opens a destination. A deeper panel should expose its actual action and report the result before claiming live behavior.

## Author seam (in-desk module)

Ship a release module as **four layers** — constants in `src/modules/`, canvas shell as `*Node.tsx`, UI in `src/ui/*Panel.tsx`, and optional encode/read helpers in `src/chain/`.

| Layer | Typical path | Responsibility |
| --- | --- | --- |
| Module constants | `src/modules/<slug>.ts` | Stable `id`, React Flow `type` / shelf `kind`, `label`, `law` or `notes`. For audited writes add `protocol` and `contracts[]` (`chainId`, `address`, viem `abi`) on the shelf row — see `src/modules/phux.ts` and `registryShelf.ts` PHUX row. |
| Canvas node | `src/<Name>Node.tsx` | Handles, title row, imports the panel; exports `make<Name>Node(position)` with default `data` from the module constants. Examples: `HexNode.tsx`, `LiquidLoansNode.tsx`. |
| Panel | `src/ui/<Name>Panel.tsx` | RPC reads (`rpcCall`, `fetchCoinBalance`), user inputs, and **prepare-only** calldata for writes. No broadcast from the panel — hand off to desk clear-sign. |
| Chain helpers (optional) | `src/chain/<protocol>*.ts` | Verified ABIs, pinned addresses, `encodeFunctionData` / prepare helpers. Example: `chain/hexStakeTx.ts` for HEX stakeStart/End. |

**Registry wire (same PR):**

1. Add the `kind` string to `src/modules/registryTypes.ts` (`ModuleKind` union).
2. Register the node component in `src/desk/nodeTypes.ts` under that key.
3. Add a shelf row in `src/modules/registryShelf.ts` with `group`, `subgroup`, `canSign`, `notes`, and `make: (p) => makeYourNode(p)`.

**Read-only vs write:** set `canSign: false` until a panel exposes a reviewed clear-sign path. Read-only modules must not call wallet sign APIs (`lab/TODO-LIBRARY.md` G2 / H3b permissions).

**Local dev only:** `npm run module:new` writes under `src/modules/dev-local/` (gitignored). Promotion to release = copy the seam above into tracked files and register — not a second desk stack.
