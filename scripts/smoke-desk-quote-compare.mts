/**
 * WAVE-400 #15 — liberty↔rubic compare shape (read-only fixtures; no RPC).
 */
import type { Node } from "@xyflow/react";
import { libertyRubicDeskCompare } from "../src/fees/deskQuoteScan.ts";

const libertyNode = {
  id: "entry-liberty",
  type: "liberty",
  position: { x: 0, y: 0 },
  data: {
    lastQuote: {
      at: 1_700_000_000_000,
      amountInWei: "1000000000000000000",
      destAmountWei: "995000000000000000",
      protocolPct: 0.5,
      routeType: "swap",
      venueId: "liberty",
    },
  },
} satisfies Node;

const rubicNode = {
  id: "entry-rubic",
  type: "entry-door",
  position: { x: 0, y: 0 },
  data: {
    venueId: "rubic",
    venueLabel: "Rubic",
    lastQuote: {
      at: 1_700_000_000_100,
      amountIn: "1000000000000000000",
      destAmountWei: "994000000000000000",
      percentFee: 0.6,
      providerType: "cex",
    },
  },
} satisfies Node;

const out = libertyRubicDeskCompare([libertyNode, rubicNode]);

if (!out.liberty || !out.rubic) {
  console.error("smoke-desk-quote-compare: expected liberty + rubic lines", out);
  process.exit(1);
}

for (const line of [out.liberty, out.rubic]) {
  if (!line.venue || !line.amountIn || !line.amountOut || !Number.isFinite(line.at)) {
    console.error("smoke-desk-quote-compare: bad line shape", line);
    process.exit(1);
  }
}

console.log(
  "ok liberty↔rubic",
  out.liberty.amountIn,
  "→",
  out.liberty.amountOut,
  "|",
  out.rubic.amountIn,
  "→",
  out.rubic.amountOut,
);