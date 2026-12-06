DeskUpdateChip offers Reload and Later. registerSw only records a waiting worker during registration, and only the Reload handler requests activation and installs the reload listener. Verified by source inspection and npm run typecheck.

Window verification: Later clears chip visibility, Reload calls applyWaitingUpdate, and registration only announces a waiting worker. Typecheck passed.

2026-12-04 source check. DeskUpdateChip routes Reload to applyWaitingUpdate and Later to setReady(false). registerSw installs its controllerchange reload listener inside applyWaitingUpdate.
Desk recheck: both updatefound and an existing waiting worker only announce availability. Reload requests activation, while Later dismisses the chip. Typecheck passed.
Current desk window verified Reload calls applyWaitingUpdate, Later dismisses the chip and registration only announces waiting workers. Typecheck passed.

Desk verification (2026-12-04). With a mocked waiting worker, registration and controllerchange caused zero activations or reloads. Applying the update then firing controllerchange produced one activation request and one reload.
Checked both registration paths and both button handlers. A waiting worker makes the chip visible, Later clears ready, and Reload arms the controller-change reload.

src/registerSw.ts:55-66 announces waiting workers, and src/ui/DeskUpdateChip.tsx:32-36 offers activation or dismissal.
Desk acceptance recheck passed. Later dismisses the chip. Reload messages the waiting worker and installs the controllerchange reload handler. Registration only announces availability.

2026-12-04 desk source verification (typecheck passed). DeskUpdateChip wires Later to dismissal and Reload to applyWaitingUpdate, while registerSw only announces an installed waiting worker.
Desk pass: registerSw calls noteWaiting on install, Later only hides the chip, and clicking Reload arms the controllerchange reload. Typecheck passed.

In an isolated waiting-worker check, registration and a controller change produced zero activation messages and zero reloads. Applying the update sent one SKIP_WAITING message and the subsequent controller change reloaded once.
Desk window recheck traced Later to setReady(false) and Reload to applyWaitingUpdate, the handler that activates the worker and waits for controllerchange. Typecheck passed.
Desk source check (2026-12-04), typecheck passed. Later dismisses the chip, while Reload calls applyWaitingUpdate and installs the controller-change reload handler.
Desk source verification traced Reload to applyWaitingUpdate and Later to setReady(false). Registration calls noteWaiting on install. The desk typecheck passed.
DeskUpdateChip binds Later to dismissal and Reload to applyWaitingUpdate. registerSw records the waiting worker without requesting activation at install. Typecheck passed.

With a waiting worker, controllerchange caused zero reloads before applyWaitingUpdate and one afterward. The chip binds Reload to that action and Later to dismissal. Typecheck passed.
Source and typecheck verified that Later dismisses the chip and Reload requests activation before the controller-change reload.
DeskUpdateChip binds Later to dismissal and Reload to applyWaitingUpdate. Source inspection found that only the latter registers the controller-change reload. Desk typecheck passed.
Source check and typecheck passed. A waiting worker raises the chip, Later clears ready, and Reload sends SKIP_WAITING and subscribes to controllerchange.

Desk source check, 2026-12-04. Reload calls applyWaitingUpdate, which requests worker activation and listens for controllerchange. Later only clears the chip. Typecheck passed.
Verified that registration announces the waiting worker, Later dismisses the chip, and Reload requests activation and installs the controller-change reload listener. Typecheck passed.
Desk source verification (2026-12-04). Later dismisses the chip, while Reload invokes the only activation and controller-change reload path in registerSw. Typecheck passed.
Verified Later dismisses the chip and only Reload requests waiting-worker activation and registers the reload callback. Desk typecheck passed.
Desk source check: registration announces the waiting worker, Reload requests activation, and Later hides the chip. Typecheck passed.

Desk source check, typecheck passed. Later dismisses the chip, and Reload calls the handler that asks the waiting worker to activate and reloads on controller change.
Desk window source verification, typecheck passed. Registration records the waiting worker. Later hides the chip, and the Reload handler requests activation and reloads on controllerchange.
Desk source check with passing typecheck. Later dismisses the chip, while clicking Reload requests worker activation and schedules a page reload on controller change.
Verified Later dismisses the chip, registration announces the waiting worker, and the Reload handler requests activation and listens for controllerchange. Typecheck passed.
DeskUpdateChip binds activation to Reload and dismissal to Later. registerSw announces a waiting worker on install. Source review and typecheck passed.
Desk source verification: Later dismisses the chip, and Reload requests activation and registers the controller-change reload handler. Typecheck passed.
Desk verification (typecheck passed). A mocked waiting worker received zero messages at registration and one SKIP_WAITING after explicit apply, followed by one reload on controller change. The Later button only dismisses the chip.
Desk source recheck, typecheck passed. DeskUpdateChip binds applyWaitingUpdate to Reload and dismisses on Later. registerSw announces a waiting worker and reloads on controller change after explicit apply.
Desk source check with passing typecheck. Later dismisses the chip. Reload applies the waiting worker and registers the controller-change reload handler.
Desk source verification passed with typecheck. DeskUpdateChip dismisses on Later and calls applyWaitingUpdate on Reload. Worker registration only announces a waiting update.

Source check confirmed registration announces a waiting worker, Later dismisses the chip, and Reload requests activation and listens for controllerchange. Desk typecheck passed.
Desk verification passed typecheck. With a waiting worker, the registration check observed zero automatic reloads and one reload after explicit activation. Later dismisses the chip.
DeskUpdateChip binds Later to dismissal and Reload to applyWaitingUpdate, which requests activation and listens for controllerchange. Registration announces a waiting worker. Typecheck passed.
Verified that both waiting-worker discovery paths announce availability, Later dismisses the chip and Reload requests activation. Typecheck passed.
With a waiting worker, a simulated controller change caused zero reloads and sent zero activation messages. Calling the Reload handler sent one SKIP_WAITING message and the next controller change reloaded once. Later dismisses the chip. Typecheck passed.

Offline desk check: registering a waiting worker sent zero activation messages and a controller change caused zero reloads. Applying the update sent SKIP_WAITING and the next controller change reloaded once. Later dismisses the chip. Desk typecheck passed.
Verified the waiting-worker registration path only announces availability. Reload posts SKIP_WAITING and registers the reload listener, while Later dismisses the chip. Typecheck passed.
Checked both waiting-worker registration paths and both chip handlers. Later dismisses the chip, and Reload requests activation and listens for controllerchange. Typecheck passed.
Source and typecheck confirm Later dismisses the chip and Reload requests worker activation. Registration announces waiting workers.
With a mocked waiting worker, Later dismissed the chip with zero activation messages and zero reloads. The Reload handler sent SKIP_WAITING and the next controller change reloaded once. Typecheck passed.
Registration announces the waiting worker. The Reload button invokes applyWaitingUpdate and arms the controller-change reload, while Later dismisses the chip. Typecheck passed.
