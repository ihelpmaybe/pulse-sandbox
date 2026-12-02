/** POWERCITY EARN + FLEX CDP — verified BorrowerOperations clear-sign. */

export const POWERCITY_MODULE = {
  id: "lend-powercity",
  type: "powercity" as const,
  label: "POWERCITY EARN/FLEX",
  law: "live · EARN/FLEX trove + SP clear-sign · earn.powercity.io / flex optional · ≠ USDL",
  notes:
    "EARN PLSX→PXDC · FLEX pHEX→HEXDC · trove + SP + liquidate clear-sign · ≠ Liquid Loans USDL",
  doorEarn: "https://earn.powercity.io",
  doorFlex: "https://flex.powercity.io",
} as const;