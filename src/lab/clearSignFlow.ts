/**
 * Clear-Sign Action Kit — one prepare → preview → (approve…) → broadcast loop.
 * Every sovereign action should arm a ClearSignPlan; panels don’t re-invent signing.
 */
import { useCallback, useEffect, useState } from "react";
import type { Address, Hex } from "viem";
import { useDesk } from "../desk/DeskContext";
import {
  isConnectUserAbort,
  plainConnectError,
} from "../trezor/plainConnectError";
import type { ClearSignTxLine } from "../ui/ClearSignTxSummary";
import {
  deskBroadcastHint,
  deskCanBroadcast,
  signAndBroadcastDesk,
  type DeskAddressSource,
} from "./signDeskTx";
import { rememberTrustedDest } from "../lib/addressDefense";

export type ClearSignStep = {
  label: string;
  /** Omitted when the step creates a contract. */
  to?: Address;
  data: Hex;
  value: bigint;
  /** Human destination when `to` is a token/router (poison / dust defense). */
  payTo?: Address;
};

/** After a mined/broadcast step only — never on preview or failed sign. */
function rememberTrustedFromStep(step: ClearSignStep): void {
  if (step.payTo) {
    rememberTrustedDest(step.payTo);
    return;
  }
  if ((step.data === "0x" || step.data === "0x0") && step.to) {
    rememberTrustedDest(step.to);
    return;
  }
  if (
    step.data.toLowerCase().startsWith("0x095ea7b3") &&
    step.data.length >= 74
  ) {
    const spenderHex = `0x${step.data.slice(34, 74)}`;
    if (/^0x[a-fA-F0-9]{40}$/.test(spenderHex)) {
      rememberTrustedDest(spenderHex);
    }
  }
}

export type ClearSignPlan = {
  /** Stable id for logs / backlog (e.g. wallet.sendPls). */
  id: string;
  /** Human title on the preview. */
  title: string;
  steps: ClearSignStep[];
  /** When set, Confirm signs/broadcasts for this chain instead of desk Pulse (369). */
  broadcastChainId?: number;
};

export type ClearSignPhase = "idle" | "preview" | "signing" | "done";

export function planToPreviewLines(plan: ClearSignPlan, chainId?: number): ClearSignTxLine[] {
  return plan.steps.map((s) => ({
    chainId: plan.broadcastChainId ?? chainId,
    label: s.label,
    to: s.to ?? "",
    valueWei: s.value,
    data: s.data,
    ...(s.payTo ? { payTo: s.payTo } : {}),
  }));
}

export function useClearSignFlow() {
  const { address, addressSource, derivationPath, rpcUrl, chainId } = useDesk();
  const [phase, setPhase] = useState<ClearSignPhase>("idle");
  const [plan, setPlan] = useState<ClearSignPlan | null>(null);
  const [preview, setPreview] = useState<ClearSignTxLine[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [txHashes, setTxHashes] = useState<string[]>([]);
  /** 1-based while signing multi-step; 0 when idle/preview/done. */
  const [signingStep, setSigningStep] = useState(0);

  const canBroadcast = deskCanBroadcast({
    addressSource,
    rpcUrl,
    from: address,
  });

  const hint = deskBroadcastHint({
    addressSource,
    rpcUrl,
    from: address,
  });

  const cancel = useCallback(() => {
    setPlan(null);
    setPreview(null);
    setError(null);
    setSigningStep(0);
    setPhase((p) => (p === "preview" || p === "signing" ? "idle" : p));
  }, []);

  /** hours-026 — disconnect clears signer; drop armed clear-sign so cards do not keep the old address */
  useEffect(() => {
    if (address) return;
    setPlan(null);
    setPreview(null);
    setError(null);
    setSigningStep(0);
    setPhase("idle");
  }, [address]);

  const arm = useCallback((next: ClearSignPlan) => {
    setError(null);
    setTxHashes([]);
    setSigningStep(0);
    if (!next.steps.length) {
      setError("Empty plan — nothing to sign");
      return false;
    }
    setPlan(next);
    setPreview(planToPreviewLines(next, chainId));
    setPhase("preview");
    return true;
  }, [chainId]);

  const confirm = useCallback(async (event: MouseEvent): Promise<boolean> => {
    if (phase !== "preview" || !plan || !address) return false;
    if (
      !(event instanceof MouseEvent) ||
      event.type !== "click" ||
      !event.isTrusted ||
      event.eventPhase === Event.NONE
    ) {
      setError("Use the confirmation button after reviewing the transaction.");
      return false;
    }
    if (!canBroadcast) {
      setError(hint);
      return false;
    }
    setPhase("signing");
    setError(null);
    const hashes: string[] = [];
    try {
      for (let stepIdx = 0; stepIdx < plan.steps.length; stepIdx += 1) {
        const step = plan.steps[stepIdx]!;
        setSigningStep(stepIdx + 1);
        const stepFace = `step ${stepIdx + 1}/${plan.steps.length}${
          step.label ? ` · ${step.label}` : ""
        }`;
        const broadcastChainId = plan.broadcastChainId ?? chainId;
        const r = await signAndBroadcastDesk({
          reviewed: preview,
          rpcUrl,
          from: address as Address,
          addressSource: addressSource as DeskAddressSource,
          derivationPath,
          tx: {
            to: step.to,
            data: step.data,
            value: step.value,
            chainId: broadcastChainId,
          },
        });
        if (!r.ok) {
          if (isConnectUserAbort(r.error)) {
            setPlan(null);
            setPreview(null);
            setError(plainConnectError(r.error));
            setSigningStep(0);
            setPhase("idle");
            setTxHashes(hashes);
            return false;
          }
          const base =
            addressSource === "trezor"
              ? plainConnectError(r.error)
              : r.error;
          const prior =
            hashes.length > 0
              ? ` · prior ok: ${hashes.map((h) => h.slice(0, 10)).join(", ")}…`
              : "";
          setError(`${stepFace} failed — ${base}${prior}`);
          setSigningStep(0);
          setPhase("preview");
          setTxHashes(hashes);
          return false;
        }
        hashes.push(r.hash);
        rememberTrustedFromStep(step);
      }
      setTxHashes(hashes);
      setSigningStep(0);
      setPhase("done");
      setPlan(null);
      setPreview(null);
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (isConnectUserAbort(msg)) {
        setPlan(null);
        setPreview(null);
        setError(
          addressSource === "trezor" ? plainConnectError(msg) : msg,
        );
        setSigningStep(0);
        setPhase("idle");
        setTxHashes(hashes);
        return false;
      }
      setError(addressSource === "trezor" ? plainConnectError(msg) : msg);
      setSigningStep(0);
      setPhase("preview");
      setTxHashes(hashes);
      return false;
    }
  }, [
    address,
    addressSource,
    canBroadcast,
    chainId,
    derivationPath,
    hint,
    phase,
    plan,
    preview,
    rpcUrl,
  ]);

  const signingFace =
    phase === "signing" && signingStep > 0 && plan
      ? `Signing ${signingStep}/${plan.steps.length}${
          plan.steps[signingStep - 1]?.label
            ? ` · ${plan.steps[signingStep - 1]!.label}`
            : ""
        }…`
      : null;

  return {
    address,
    addressSource,
    phase,
    plan,
    preview,
    error,
    txHashes,
    canBroadcast,
    hint,
    signingStep,
    signingFace,
    arm,
    confirm,
    cancel,
    setError,
  };
}
