import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchHomeAmbSignaturesBlob,
  fetchOmniClaimMessageFromBurnTx,
  isOmniSigsPendingError,
} from "../chain/omnibridgeClaimFetch";
import { DEFAULT_RPC_URL, PULSE_DESK_CHAIN_ID } from "../modules/rpc-endpoints";

export type OmniCorridorStep =
  | "burn"
  | "load"
  | "sigs"
  | "preview"
  | "confirm";

export type OmniCorridorPhase =
  | "idle"
  | "loading-msg"
  | "fetching-sigs"
  | "waiting-sigs"
  | "ready"
  | "error";

const TX_HASH_RE = /^0x[a-fA-F0-9]{64}$/;
const SIG_POLL_MS = 15_000;
const SIG_POLL_MAX = 24;

function normalizeBurnTx(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  const with0x = s.startsWith("0x") ? s : `0x${s}`;
  return TX_HASH_RE.test(with0x) ? with0x : null;
}

function hasMessageBytes(message: string): boolean {
  const s = message.trim().replace(/\s/g, "");
  if (!s) return false;
  const with0x = s.startsWith("0x") ? s : `0x${s}`;
  return with0x.length > 2;
}

type Args = {
  rpcUrl: string;
  burnTx: string;
  message: string;
  signatures: string;
  setMessage: (v: string) => void;
  setSignatures: (v: string) => void;
};

export function useOmniClaimCorridor({
  rpcUrl,
  burnTx,
  message,
  signatures,
  setMessage,
  setSignatures,
}: Args) {
  const [phase, setPhase] = useState<OmniCorridorPhase>("idle");
  const [fetchErr, setFetchErr] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pollHint, setPollHint] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const runGen = useRef(0);

  const pulseRpc =
    rpcUrl.trim() && rpcUrl !== "" ? rpcUrl : DEFAULT_RPC_URL;

  const clearPoll = useCallback(() => {
    if (pollTimer.current) {
      clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
    setPollCount(0);
    setPollHint(null);
  }, []);

  const fetchSigsOnce = useCallback(
    async (msg: string, pulseUrl: string) => {
      const out = await fetchHomeAmbSignaturesBlob(pulseUrl, msg);
      if (out.ok) {
        setSignatures(out.signatures);
        setStatus(`${out.count} validator sig(s) from Home AMB`);
        setPhase("ready");
        clearPoll();
        return true;
      }
      if (isOmniSigsPendingError(out.error)) {
        setPhase("waiting-sigs");
        return false;
      }
      setFetchErr(out.error);
      setPhase("error");
      clearPoll();
      return false;
    },
    [clearPoll, setSignatures],
  );

  const runCorridor = useCallback(
    async (hashRaw: string) => {
      const hash = normalizeBurnTx(hashRaw);
      if (!hash) return;

      const gen = ++runGen.current;
      clearPoll();
      setFetchErr(null);
      setStatus(null);
      setPhase("loading-msg");

      const msgOut = await fetchOmniClaimMessageFromBurnTx(pulseRpc, hash);
      if (gen !== runGen.current) return;

      if (!msgOut.ok) {
        setFetchErr(msgOut.error);
        setPhase("error");
        return;
      }
      setMessage(msgOut.message);
      setStatus("Message loaded from burn tx");

      setPhase("fetching-sigs");
      const ready = await fetchSigsOnce(msgOut.message, pulseRpc);
      if (gen !== runGen.current) return;

      if (!ready) {
        setPollHint(
          "Validators still signing on Pulse — auto-polling Home AMB (usually a few minutes).",
        );
        let attempts = 0;
        const msgHex = msgOut.message;
        pollTimer.current = setInterval(() => {
          void (async () => {
            attempts += 1;
            setPollCount(attempts);
            if (attempts > SIG_POLL_MAX) {
              clearPoll();
              setFetchErr(
                "Signatures not ready after polling — wait longer and Run corridor again",
              );
              setPhase("error");
              return;
            }
            setPhase("waiting-sigs");
            const ok = await fetchSigsOnce(msgHex, pulseRpc);
            if (ok) clearPoll();
          })();
        }, SIG_POLL_MS);
      }
    },
    [clearPoll, fetchSigsOnce, pulseRpc, setMessage],
  );

  const burnTxStable = burnTx.trim();

  useEffect(() => {
    const hash = normalizeBurnTx(burnTxStable);
    if (!hash) {
      setPhase("idle");
      clearPoll();
      return;
    }
    const t = window.setTimeout(() => {
      void runCorridor(hash);
    }, 500);
    return () => {
      window.clearTimeout(t);
      runGen.current += 1;
    };
  }, [burnTxStable, clearPoll, runCorridor]);

  useEffect(() => () => clearPoll(), [clearPoll]);

  const stepDone = useCallback(
    (step: OmniCorridorStep): boolean => {
      switch (step) {
        case "burn":
          return normalizeBurnTx(burnTx) != null;
        case "load":
          return hasMessageBytes(message);
        case "sigs":
          return hasMessageBytes(signatures);
        case "preview":
          return hasMessageBytes(message) && hasMessageBytes(signatures);
        case "confirm":
          return false;
        default:
          return false;
      }
    },
    [burnTx, message, signatures],
  );

  const activeStep = ((): OmniCorridorStep => {
    if (phase === "loading-msg") return "load";
    if (phase === "fetching-sigs" || phase === "waiting-sigs") return "sigs";
    if (phase === "ready") return "preview";
    if (normalizeBurnTx(burnTx)) return "load";
    return "burn";
  })();

  const manualRetrySigs = useCallback(async () => {
    if (!hasMessageBytes(message)) return;
    clearPoll();
    setFetchErr(null);
    setPhase("fetching-sigs");
    await fetchSigsOnce(message, pulseRpc);
  }, [clearPoll, fetchSigsOnce, message, pulseRpc]);

  return {
    phase,
    activeStep,
    stepDone,
    fetchErr,
    status,
    pollHint,
    pollCount,
    pulseChainId: PULSE_DESK_CHAIN_ID,
    manualRetrySigs,
    runCorridor: () => void runCorridor(burnTx),
  };
}