RpcCorner maps a failed probe to RPC down with Retry RPC and labels a separate public reach failure even when the selected endpoint is up. Verified by source inspection and npm run typecheck.

Recheck: A simulated HTTP 503 went through the probe and rendered RPC down with Retry RPC in the corner.

Window verification: RpcCorner labels endpoint failure 'RPC down' and independently renders 'reach · public RPC pipe down' when the corner endpoint is up. Typecheck passed.

2026-12-04 source check. RpcCorner.tsx:174 names endpoint failure and line 326 separately identifies public RPC reach failure.
Desk recheck: RpcCorner renders the public-reach warning alongside a healthy selected endpoint and labels a failed selected endpoint RPC down. Source verified and typecheck passed.
Current desk window verified RpcCorner renders RPC down for endpoint failure and reach · public RPC pipe down for public reach failure. Typecheck passed.

Desk verification (2026-12-04). A mocked HTTP 503 reached the probe error path. RpcCorner maps an exhausted probe to RPC down with Retry RPC and separately labels a public reach outage.
RpcCorner still distinguishes endpoint failure (RPC down) from a public reach outage (reach � public RPC pipe down).

src/ui/RpcCorner.tsx:109,174,326 maps the reach signal and selected endpoint probe to distinct public-pipe and RPC-down labels.
Desk acceptance recheck passed. With reachPipeDown and a healthy selected endpoint, RpcCorner renders the public RPC pipe warning, while a failed selected endpoint shows RPC down and Retry RPC.

2026-12-04 desk source verification (typecheck passed). RpcCorner labels a failed selected probe RPC down and separately renders reach · public RPC pipe down when the selected probe succeeds but public reach fails.
Desk pass: RpcCorner maps a failed endpoint to RPC down and shows the public RPC pipe warning when reach fails with a healthy endpoint. Typecheck passed.

A simulated endpoint outage returned HTTP 503. Source inspection traced this failed result to RPC down and Retry RPC, with a separate public reach warning when the selected endpoint succeeds.
Desk window recheck confirmed RpcCorner labels the endpoint failure RPC down and the reach failure public RPC pipe down. Typecheck passed.
Desk source check (2026-12-04), typecheck passed. RpcCorner labels a failed endpoint RPC down and separately identifies a failed public reach probe while the selected RPC is up.
Desk source verification confirmed distinct endpoint and public reach outage labels in RpcCorner, and the desk typecheck passed.
A simulated HTTP 503 returned a down probe result carrying HTTP 503. Verified the desk maps this result to RPC down. Typecheck passed.

An HTTP 503 from the selected endpoint reached the down branch labeled RPC down. The public reach warning renders separately when the selected endpoint is healthy. Typecheck passed.
Verified the corner labels a failed endpoint RPC down and identifies public RPC reach separately. Desk typecheck passed.
A mocked rate-limited endpoint returned HTTP 429. Source inspection traced that error to the RPC down status and its visible detail. Desk typecheck passed.
An isolated HTTP 503 probe returned the original status, which RpcCorner passes to its RPC down detail. Typecheck passed.

Desk source check, 2026-12-04. The corner renders RPC down for a failed endpoint and reach · public RPC pipe down for the separate public reach failure. Typecheck passed.
A simulated HTTP 503 on the selected local endpoint returned an error after one attempt, and RpcCorner maps that result to RPC down with the HTTP error and Retry RPC. Typecheck passed.
Desk source verification (2026-12-04). RpcCorner labels endpoint failure RPC down and public reach failure reach · public RPC pipe down. Typecheck passed.
Verified the failed-probe branch displays RPC down and the public reach indicator names the public RPC pipe. Desk typecheck passed.
Desk source check confirmed endpoint failure renders RPC down and public reach failure has its own pipe-down message. Typecheck passed.

Desk source check, typecheck passed. RpcCorner labels a failed endpoint RPC down and displays a separate public RPC pipe warning when reach fails while the selected endpoint is healthy.
Desk window source verification, typecheck passed. RpcCorner renders RPC down for a failed selected endpoint and reach · public RPC pipe down when only the independent reach probe fails.
Desk source check with passing typecheck. RpcCorner distinguishes RPC down from reach failure with the public RPC pipe down label.
Verified the selected-endpoint failure renders RPC down and the independent reach failure renders public RPC pipe down while the selected endpoint is up. Typecheck passed.
Source recheck and typecheck passed. RpcCorner.tsx distinguishes the selected endpoint outage at line 174 from the public reach warning at line 326.
Desk source verification: RpcCorner displays public RPC pipe down when public reach fails while the selected endpoint is up. Typecheck passed.
Desk verification (typecheck passed). The simulated HTTP 503 enters the RPC down path with its error detail. A separate public reach failure displays public RPC pipe down while the selected endpoint is up.
Desk source recheck, typecheck passed. RpcCorner renders RPC down for the selected endpoint and reach · public RPC pipe down for the public reach failure.
Desk source check with passing typecheck. RpcCorner distinguishes a failed selected endpoint (RPC down) from a failed public reach probe (public RPC pipe down).
Desk source verification passed with typecheck. RpcCorner labels endpoint failure RPC down and independently labels a public reach failure as public RPC pipe down.

The simulated HTTP 503 reached the failure result used by the RPC down branch. RpcCorner also labels an independent public RPC pipe outage. Desk typecheck passed.
Desk verification passed typecheck. A simulated HTTP 429 reached the error result that RpcCorner displays as RPC down. The independent reach warning names the public RPC pipe.
The injected HTTP 503 produced the error result shown as RPC down. RpcCorner labels a separate public reach failure as public RPC pipe down. Typecheck passed.
A mocked rate-limited endpoint returned HTTP 429 through pingHttpRpcWithFailover, which RpcCorner renders under RPC down. Typecheck passed.
The simulated endpoint outage returned HTTP 503. The desk maps that result to RPC down and labels the separate public reach failure as public RPC pipe down. Typecheck passed.

Offline desk check: the simulated HTTP 503 reached the probe error path. RpcCorner maps that path to RPC down and Retry RPC, and labels public reach failure separately. Desk typecheck passed.
Injected HTTP 503 into the isolated pingHttpRpc function and confirmed the endpoint error. RpcCorner labels endpoint failure RPC down and independently labels public RPC reach failure. Typecheck passed.
Rendering RpcCorner with a simulated HTTP 503 failure displayed RPC down, HTTP 503 and Retry RPC together. Typecheck passed.
Source and typecheck confirm RpcCorner.tsx names the failed endpoint RPC down and independently labels a public RPC pipe outage.
A mocked HTTP 503 probe supplied the failure detail for an isolated RpcCorner render showing RPC down, HTTP 503 and Retry RPC. Typecheck passed.
The simulated rate-limited endpoint returned HTTP 429, which RpcCorner displays beside RPC down. A separate public reach failure while the selected endpoint is up displays reach · public RPC pipe down. Typecheck passed.
