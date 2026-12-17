import { encodeFunctionData, type Hex } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import { HEDRON_CONTRACTS } from "../hedron";
import { hedronWriteAbi, parseHsiAddress, parseUint } from "./hedronPlansShared";

export function prepareHedronLoanPayment(args: {
  hsiIndex: string;
  hsiAddress: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "loanPayment",
    args: [hsiIndex, hsiAddress],
  });
  return {
    id: "hex.hsi.loanPayment",
    title: "Hedron · loanPayment",
    steps: [
      {
        label: `loanPayment · #${hsiIndex}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronLoanPayoff(args: {
  hsiIndex: string;
  hsiAddress: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "loanPayoff",
    args: [hsiIndex, hsiAddress],
  });
  return {
    id: "hex.hsi.loanPayoff",
    title: "Hedron · loanPayoff",
    steps: [
      {
        label: `loanPayoff · #${hsiIndex}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronLoanInstanced(args: {
  hsiIndex: string;
  hsiAddress: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "loanInstanced",
    args: [hsiIndex, hsiAddress],
  });
  return {
    id: "hex.hsi.loanInstanced",
    title: "Hedron · loanInstanced",
    steps: [
      {
        label: `loanInstanced · #${hsiIndex}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronLoanLiquidate(args: {
  owner: string;
  hsiIndex: string;
  hsiAddress: string;
}): ClearSignPlan | { error: string } {
  const owner = parseHsiAddress(args.owner);
  if (typeof owner === "object") return { error: "bad loan owner" };
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "loanLiquidate",
    args: [owner, hsiIndex, hsiAddress],
  });
  return {
    id: "hex.hsi.loanLiquidate",
    title: "Hedron · loanLiquidate",
    steps: [
      {
        label: `loanLiquidate · owner ${owner.slice(0, 8)}… · #${hsiIndex}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronLoanLiquidateBid(args: {
  liquidationId: string;
  liquidationBid: string;
}): ClearSignPlan | { error: string } {
  const liquidationId = parseUint(args.liquidationId, "liquidation id");
  if (typeof liquidationId === "object") return liquidationId;
  const liquidationBid = parseUint(args.liquidationBid, "liquidation bid");
  if (typeof liquidationBid === "object") return liquidationBid;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "loanLiquidateBid",
    args: [liquidationId, liquidationBid],
  });
  return {
    id: "hex.hsi.loanLiquidateBid",
    title: "Hedron · loanLiquidateBid",
    steps: [
      {
        label: `loanLiquidateBid · id ${liquidationId} · bid ${liquidationBid}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronLoanLiquidateExit(args: {
  hsiIndex: string;
  liquidationId: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const liquidationId = parseUint(args.liquidationId, "liquidation id");
  if (typeof liquidationId === "object") return liquidationId;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "loanLiquidateExit",
    args: [hsiIndex, liquidationId],
  });
  return {
    id: "hex.hsi.loanLiquidateExit",
    title: "Hedron · loanLiquidateExit",
    steps: [
      {
        label: `loanLiquidateExit · #${hsiIndex} · liq ${liquidationId}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronProofOfBenevolence(args: {
  amountWei: string;
}): ClearSignPlan | { error: string } {
  const amount = parseUint(args.amountWei, "HDRN amount (wei)");
  if (typeof amount === "object") return amount;
  if (amount <= 0n) return { error: "HDRN burn amount must be > 0" };

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "proofOfBenevolence",
    args: [amount],
  });
  return {
    id: "hex.hsi.proofOfBenevolence",
    title: "Hedron · proofOfBenevolence",
    steps: [
      {
        label: `proofOfBenevolence · burn ${amount}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}