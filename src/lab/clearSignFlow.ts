/**
 * Clear-Sign Action Kit — one prepare → preview → (approve…) → broadcast loop.
 * Every sovereign action should arm a ClearSignPlan; panels don’t re-invent signing.
 */
import { useCallback, useEffect, useRef, useState } from "react";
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
  const lower = step.data.toLowerCase();
  if (
    (lower.startsWith("0x095ea7b3") || lower.startsWith("0xa9059cbb")) &&
    step.data.length >= 74 &&
    /^0{24}$/.test(step.data.slice(10, 34))
  ) {
    const targetHex = `0x${step.data.slice(34, 74)}`;
    if (/^0x[a-fA-F0-9]{40}$/.test(targetHex)) {
      rememberTrustedDest(targetHex);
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
  const signingRef = useRef(false);
  const flowEpochRef = useRef(0);
  const armedContextRef = useRef<{
    address: string | null;
    addressSource: typeof addressSource;
    chainId: number;
    fixedChain: boolean;
  } | null>(null);

  useEffect(() => {
    return () => {
      flowEpochRef.current += 1;
    };
  }, []);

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
    flowEpochRef.current += 1;
    armedContextRef.current = null;
    setPlan(null);
    setPreview(null);
    setError(null);
    setSigningStep(0);
    setPhase((p) => (p === "preview" || p === "signing" ? "idle" : p));
  }, []);

  /** Drop armed clear-sign on disconnect, signer switch, or active chain switch. */
  useEffect(() => {
    const armed = armedContextRef.current;
    const signerChanged =
      !address ||
      (armed !== null &&
        (armed.address !== address ||
          armed.addressSource !== addressSource ||
          (!armed.fixedChain && armed.chainId !== chainId)));
    if (!signerChanged) return;
    flowEpochRef.current += 1;
    armedContextRef.current = null;
    setPlan(null);
    setPreview(null);
    setError(null);
    setSigningStep(0);
    setPhase("idle");
  }, [address, addressSource, chainId]);

  const arm = useCallback((next: ClearSignPlan) => {
    flowEpochRef.current += 1;
    setError(null);
    setTxHashes([]);
    setSigningStep(0);
    if (!next.steps.length) {
      setError("Empty plan — nothing to sign");
      return false;
    }
    armedContextRef.current = {
      address,
      addressSource,
      chainId,
      fixedChain: next.broadcastChainId !== undefined,
    };
    setPlan(next);
    setPreview(planToPreviewLines(next, chainId));
    setPhase("preview");
    return true;
  }, [address, addressSource, chainId]);

  const confirm = useCallback(async (event: MouseEvent): Promise<boolean> => {
    if (signingRef.current || phase !== "preview" || !plan || !address) return false;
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
    signingRef.current = true;
    const epoch = flowEpochRef.current;
    setPhase("signing");
    setError(null);
    const hashes: string[] = [];
    const totalSteps = plan.steps.length;
    try {
      for (let stepIdx = 0; stepIdx < totalSteps; stepIdx += 1) {
        if (flowEpochRef.current !== epoch) return false;
        const step = plan.steps[stepIdx]!;
        setSigningStep(stepIdx + 1);
        const stepFace = `step ${stepIdx + 1}/${totalSteps}${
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
        if (flowEpochRef.current !== epoch) return false;
        if (!r.ok) {
          if (isConnectUserAbort(r.error)) {
            armedContextRef.current = null;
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
          if (hashes.length > 0) {
            const remainingSteps = plan.steps.slice(stepIdx);
            setPlan({ ...plan, steps: remainingSteps });
            setPreview((prev) => (prev ? prev.slice(stepIdx) : null));
          }
          setError(`${stepFace} failed — ${base}${prior}`);
          setSigningStep(0);
          setPhase("preview");
          setTxHashes(hashes);
          return false;
        }
        hashes.push(r.hash);
        rememberTrustedFromStep(step);
      }
      if (flowEpochRef.current !== epoch) return false;
      armedContextRef.current = null;
      setTxHashes(hashes);
      setSigningStep(0);
      setPhase("done");
      setPlan(null);
      setPreview(null);
      return true;
    } catch (e) {
      if (flowEpochRef.current !== epoch) return false;
      const msg = e instanceof Error ? e.message : String(e);
      if (isConnectUserAbort(msg)) {
        armedContextRef.current = null;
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
      if (hashes.length > 0 && hashes.length < totalSteps) {
        const remainingSteps = plan.steps.slice(hashes.length);
        setPlan({ ...plan, steps: remainingSteps });
        setPreview((prev) => (prev ? prev.slice(hashes.length) : null));
      }
      setError(addressSource === "trezor" ? plainConnectError(msg) : msg);
      setSigningStep(0);
      setPhase("preview");
      setTxHashes(hashes);
      return false;
    } finally {
      signingRef.current = false;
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
