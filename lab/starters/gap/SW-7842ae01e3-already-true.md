# SW-7842ae01e3 — already true

`useDeskCanvas.onConnect` already passes `data: { hand: true }` with `deskHandEdgeFields()`.
`onReconnect` also stamps `hand: true`. Ticket text is stale.
