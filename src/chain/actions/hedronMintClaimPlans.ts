import { encodeFunctionData, type Hex } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import { HEDRON_CONTRACTS } from "../hedron";
import {
  hedronWriteAbi,
  parseHsiAddress,
  parseStakeId,
  parseUint,
} from "./hedronPlansShared";

export function prepareHedronMintNative(args: {
  stakeIndex: string;
  stakeId: string;
}): ClearSignPlan | { error: string } {
  const stakeIndex = parseUint(args.stakeIndex, "stake index");
  if (typeof stakeIndex === "object") return stakeIndex;
  const stakeId = parseStakeId(args.stakeId);
  if (typeof stakeId === "object") return stakeId;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "mintNative",
    args: [stakeIndex, stakeId],
  });
  return {
    id: "hex.hsi.mintNative",
    title: "Hedron · mint (not a stake)",
    steps: [
      {
        label: `mint · HEX stake #${stakeIndex} id ${stakeId} · not a stake`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronMintInstanced(args: {
  hsiIndex: string;
  hsiAddress: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "mintInstanced",
    args: [hsiIndex, hsiAddress],
  });
  return {
    id: "hex.hsi.mintInstanced",
    title: "Hedron · mint (not a stake)",
    steps: [
      {
        label: `mint · HSI #${hsiIndex} · not a stake`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronClaimNative(args: {
  stakeIndex: string;
  stakeId: string;
}): ClearSignPlan | { error: string } {
  const stakeIndex = parseUint(args.stakeIndex, "stake index");
  if (typeof stakeIndex === "object") return stakeIndex;
  const stakeId = parseStakeId(args.stakeId);
  if (typeof stakeId === "object") return stakeId;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "claimNative",
    args: [stakeIndex, stakeId],
  });
  return {
    id: "hex.hsi.claimNative",
    title: "Hedron · claimNative",
    steps: [
      {
        label: `claimNative · #${stakeIndex} id ${stakeId}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareHedronClaimInstanced(args: {
  hsiIndex: string;
  hsiAddress: string;
  hsiStarterAddress: string;
}): ClearSignPlan | { error: string } {
  const hsiIndex = parseUint(args.hsiIndex, "hsi index");
  if (typeof hsiIndex === "object") return hsiIndex;
  const hsiAddress = parseHsiAddress(args.hsiAddress);
  if (typeof hsiAddress === "object") return hsiAddress;
  const starter = parseHsiAddress(args.hsiStarterAddress);
  if (typeof starter === "object") return starter;

  const data = encodeFunctionData({
    abi: hedronWriteAbi,
    functionName: "claimInstanced",
    args: [hsiIndex, hsiAddress, starter],
  });
  return {
    id: "hex.hsi.claimInstanced",
    title: "Hedron · claimInstanced",
    steps: [
      {
        label: `claimInstanced · #${hsiIndex}`,
        to: HEDRON_CONTRACTS.hedron,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}