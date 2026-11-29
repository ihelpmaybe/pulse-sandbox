import { computeCorridor, flatUsdToWei } from "../src/fees/compute.ts";
import { FEE_SCHEMA_VERSION } from "../src/fees/types.ts";

console.log("8usd@1", flatUsdToWei(8, 1, 18)?.toString());
const corridor = {
  id: "t",
  label: "t",
  schemaVersion: FEE_SCHEMA_VERSION,
  amountInDecimals: 18,
  planningPriceUsd: 1,
  hops: [
    {
      id: "hop-cb",
      label: "Coinbase",
      role: "onramp" as const,
      legs: [
        { id: "s", label: "spread", kind: "pct" as const, bps: 90, source: "manual" as const },
        { id: "w", label: "withdraw", kind: "flat" as const, flatUsd: 8, source: "estimate" as const },
      ],
    },
  ],
};
const amount = 1000n * 10n ** 18n;
const out = computeCorridor(corridor, amount);
console.log("fee", Number(out.totalCostBaseApprox) / 1e18);
console.log("out", Number(out.amountOutApprox) / 1e18);
