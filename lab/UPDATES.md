# Updates (no silent upgrades)

House rule (PulseChain Garden / vault): **remind, never shove.**

| Layer | Rule |
| --- | --- |
| npm deps | Exact pins in `package.json` + lockfile. No `^` float. |
| Service worker | New shell waits. User clicks **Reload** on the top-bar chip. |
| Forbidden | Auto `skipWaiting` on install, force-reload, silent claim of a new build |

SW: `public/sw.js` listens for `{ type: "SKIP_WAITING" }` only after the user opts in (`registerSw.ts` + `DeskUpdateChip`).
