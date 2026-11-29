import { useCallback } from "react";
import type { Address } from "viem";
import {
  buildPhuxGuidedJoinPreset,
  buildPhuxGuidedSwapPreset,
  type PhuxGuidedPool,
  preparePhuxVaultJoinGuided,
  preparePhuxVaultSwapGuided,
} from "../chain/phux";
import type { useClearSignFlow } from "../lab/clearSignFlow";

type Op = "swap" | "join" | "exit";

type GuidedSetters = {
  setOp: (o: Op) => void;
  setPoolId: (s: string) => void;
  setUserData: (s: string) => void;
  setKind: (s: string) => void;
  setAssetIn: (s: string) => void;
  setAssetOut: (s: string) => void;
  setAmount: (s: string) => void;
  setLimit: (s: string) => void;
  setDeadline: (s: string) => void;
  setSender: (s: string) => void;
  setRecipient: (s: string) => void;
  setAssets: (s: string) => void;
  setAmounts: (s: string) => void;
  setFromInternal: (b: boolean) => void;
  setToInternal: (b: boolean) => void;
  setGuidedLine: (s: string | null) => void;
  setGuidedBusy: (b: boolean) => void;
};

type Flow = ReturnType<typeof useClearSignFlow>;

export function usePhuxVaultGuided(
  rpcUrl: string,
  address: string | null,
  flow: Flow,
  setters: GuidedSetters,
) {
  const oneClickGuidedJoin = useCallback(
    async (pool: PhuxGuidedPool) => {
      if (!address) {
        flow.setError("Set signer — Practice money or Wallet");
        return;
      }
      setters.setGuidedBusy(true);
      setters.setGuidedLine(null);
      try {
        const preset = await buildPhuxGuidedJoinPreset(pool, 0, rpcUrl);
        if ("error" in preset) {
          flow.setError(preset.error);
          return;
        }
        const who = address as Address;
        setters.setOp("join");
        setters.setPoolId(preset.poolId);
        setters.setUserData(preset.userData);
        setters.setSender(who);
        setters.setRecipient(who);
        setters.setAssets(preset.assets.join(","));
        setters.setAmounts(preset.maxAmountsIn.map(String).join(","));
        setters.setFromInternal(false);

        const plan = preparePhuxVaultJoinGuided({
          poolId: preset.poolId,
          sender: who,
          recipient: who,
          assets: preset.assets,
          maxAmountsIn: preset.maxAmountsIn,
          userData: preset.userData,
          fromInternalBalance: false,
        });
        if ("error" in plan) {
          flow.setError(plan.error);
          return;
        }
        flow.arm(plan);
        const tag = pool === "usdc" ? "USDC" : "WPLS";
        const mismatch =
          preset.dugPoolId.toLowerCase() !== preset.samplePoolId.toLowerCase();
        setters.setGuidedLine(
          mismatch
            ? `Guided ${tag} pool 0 · routeFinder poolId · userData from scan join (${preset.assets.length} assets) · edit amounts before sign`
            : `Guided ${tag} pool 0 · poolId + userData from scan · edit amounts before sign`,
        );
      } finally {
        setters.setGuidedBusy(false);
      }
    },
    [address, flow, rpcUrl, setters],
  );

  const oneClickGuidedSwap = useCallback(
    async (pool: PhuxGuidedPool) => {
      if (!address) {
        flow.setError("Set signer — Practice money or Wallet");
        return;
      }
      setters.setGuidedBusy(true);
      setters.setGuidedLine(null);
      try {
        const preset = await buildPhuxGuidedSwapPreset(pool, 0, rpcUrl);
        if ("error" in preset) {
          flow.setError(preset.error);
          return;
        }
        const who = address as Address;
        setters.setOp("swap");
        setters.setPoolId(preset.poolId);
        setters.setKind(String(preset.kind));
        setters.setAssetIn(preset.assetIn);
        setters.setAssetOut(preset.assetOut);
        setters.setAmount(preset.amount.toString());
        setters.setUserData(preset.userData);
        setters.setLimit(preset.limit.toString());
        setters.setDeadline(preset.deadline.toString());
        setters.setSender(who);
        setters.setRecipient(who);
        setters.setFromInternal(false);
        setters.setToInternal(false);

        const plan = preparePhuxVaultSwapGuided({
          poolId: preset.poolId,
          sender: who,
          recipient: who,
          assetIn: preset.assetIn,
          assetOut: preset.assetOut,
          amount: preset.amount,
          userData: preset.userData,
          limit: preset.limit,
          deadline: preset.deadline,
        });
        if ("error" in plan) {
          flow.setError(plan.error);
          return;
        }
        flow.arm(plan);
        const tag = pool === "usdc" ? "USDC" : "WPLS";
        const mismatch =
          preset.dugPoolId.toLowerCase() !== preset.samplePoolId.toLowerCase();
        const udNote =
          preset.userDataSource === "empty-best-effort"
            ? "userData empty (scan sample) · stable pairs usually ok"
            : "userData from scan swap · edit amount/limit before sign";
        setters.setGuidedLine(
          mismatch
            ? `Guided ${tag} swap pool 0 · routeFinder poolId · ${preset.assetIn.slice(0, 8)}…→${preset.assetOut.slice(0, 8)}… · ${udNote}`
            : `Guided ${tag} swap pool 0 · poolId matches scan · ${udNote}`,
        );
      } finally {
        setters.setGuidedBusy(false);
      }
    },
    [address, flow, rpcUrl, setters],
  );

  return { oneClickGuidedJoin, oneClickGuidedSwap };
}