import assert from "node:assert/strict";
import { plugHexStake, plugLiquidLoansVault, plugsPulsexLpFromBag } from "../src/desk/positionPlugs.ts";

const hex = plugHexStake(
  "0x1111111111111111111111111111111111111111",
  {
    index: 0,
    stakeId: 42,
    stakedDays: 365,
    lockedDay: 1,
    unlockedDay: 366,
    hearts: 1_000_000n,
    stakeShares: 2n,
    isAutoStake: false,
    formattedHex: "1",
  },
);
assert.equal(hex.v, 1);
assert.equal(hex.kind, "hex-stake");

const ll = plugLiquidLoansVault(
  "0x1111111111111111111111111111111111111111",
  { coll: 1n, debt: 2n },
);
assert.equal(ll.kind, "liquid-loans-vault");

const lp = plugsPulsexLpFromBag(
  "0x1111111111111111111111111111111111111111",
  [
    {
      symbol: "PLSX-PLS",
      kind: "lp-pair",
      amount: 1.5,
      usd: null,
      priced: false,
    },
  ],
);
assert.equal(lp.length, 1);
assert.equal(lp[0]?.kind, "pulsex-lp");

console.log("smoke-position-plugs ok");