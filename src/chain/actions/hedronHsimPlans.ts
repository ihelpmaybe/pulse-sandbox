import { encodeFunctionData, erc20Abi, type Hex } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import { preparedToPlan } from "./preparedToPlan";
import { HEX_TOKEN } from "../hexGlobal";
import { parseHexAmount, parseStakeDays } from "../hexStakeTx";
import { HEDRON_CONTRACTS } from "../hedron";
import { hsimWriteAbi, parseHsiAddress, parseUint } from "./hedronPlansShared";

/** Approve HEX → HSIM, then HSIM.hexStakeStart. */
export function prepareHsimHexStakeStart(args: {
  amountHex: string;
  lengthDays: string;
}): ClearSignPlan | { error: string } {
  const hearts = parseHexAmount(args.amountHex);
  if (!hearts) return { error: "bad HEX amount" };
  const length = parseStakeDays(args.lengthDays);
  if (length === null) return { error: "bad stake length (days)" };

  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [HEDRON_CONTRACTS.hsim, hearts],
  });
  const startData = encodeFunctionData({
    abi: hsimWriteAbi,
    functionName: "hexStakeStart",
    args: [hearts, BigInt(length)],
  });

  return preparedToPlan(
    "hex.hsi.stakeStart",
    "HSIM · hexStakeStart",
    {
      to: HEDRON_CONTRACTS.hsim,
      data: startData as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: HEX_TOKEN,
      approveData: approveData as Hex,
    },
    `hexStakeStart · ${args.amountHex} HEX · ${length}d`,
    "Approve HEX → HSIM",
  );
}

export function prepareHsimHexStakeEnd(args: {
  hsiIndex: string;
  hsiAddress: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;

  const data = encodeFunctionData({
    abi: hsimWriteAbi,
    functionName: "hexStakeEnd",
    args: [hsiIndex, hsiAddress],
  });
  return {
    id: "hex.hsi.stakeEnd",
    title: "HSIM · hexStakeEnd",
    steps: [
      {
        label: `hexStakeEnd · #${hsiIndex} · ${hsiAddress.slice(0, 8)}…`,
        to: HEDRON_CONTRACTS.hsim,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHsimHexStakeTokenize(args: {
  hsiIndex: string;
  hsiAddress: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;

  const data = encodeFunctionData({
    abi: hsimWriteAbi,
    functionName: "hexStakeTokenize",
    args: [hsiIndex, hsiAddress],
  });
  return {
    id: "hex.hsi.tokenize",
    title: "HSIM · hexStakeTokenize",
    steps: [
      {
        label: `hexStakeTokenize · #${hsiIndex}`,
        to: HEDRON_CONTRACTS.hsim,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHsimHexStakeDetokenize(args: {
  tokenId: string;
}): ClearSignPlan | { error: string } {
  const tokenId = parseUint(args.tokenId, "HSI token id");
  if (typeof tokenId === "object") return tokenId;

  const data = encodeFunctionData({
    abi: hsimWriteAbi,
    functionName: "hexStakeDetokenize",
    args: [tokenId],
  });
  return {
    id: "hex.hsi.detokenize",
    title: "HSIM · hexStakeDetokenize",
    steps: [
      {
        label: `hexStakeDetokenize · token ${tokenId}`,
        to: HEDRON_CONTRACTS.hsim,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHsimHsiTransfer(args: {
  currentHolder: string;
  hsiIndex: string;
  hsiAddress: string;
  newHolder: string;
}): ClearSignPlan | { error: string } {
  const currentHolder = parseHsiAddress(args.currentHolder);
  if (typeof currentHolder === "object") return { error: "bad current holder" };
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;
  const newHolder = parseHsiAddress(args.newHolder);
  if (typeof newHolder === "object") return { error: "bad new holder" };

  const data = encodeFunctionData({
    abi: hsimWriteAbi,
    functionName: "hsiTransfer",
    args: [currentHolder, hsiIndex, hsiAddress, newHolder],
  });
  return {
    id: "hex.hsi.transfer",
    title: "HSIM · hsiTransfer",
    steps: [
      {
        label: `hsiTransfer · #${hsiIndex} → ${newHolder.slice(0, 8)}…`,
        to: HEDRON_CONTRACTS.hsim,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}