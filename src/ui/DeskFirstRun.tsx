/**
 * First-run coach — plain English, one job per step. Reopen via How?
 * See START-HERE.md · lab/UPDATES.md
 */
import { useCallback, useEffect, useState } from "react";

const INTRO_KEY = "pulse-sandbox-intro-v1";

type Step = "welcome" | "path" | "signer" | "ready";
type IntroFlag = "done" | "skipped" | null;

function readFlag(): IntroFlag {
  try {
    const v = localStorage.getItem(INTRO_KEY);
    if (v === "done" || v === "skipped") return v;
  } catch {
    /* private mode */
  }
  return null;
}

function writeFlag(v: "done" | "skipped"): void {
  try {
    localStorage.setItem(INTRO_KEY, v);
  } catch {
    /* ignore */
  }
}

type Props = {
  onCoinbasePath: () => void;
  onStarterDesk: () => void;
  /** Controlled open from How? — when true, show from welcome */
  forceOpen?: boolean;
  onForceOpenConsumed?: () => void;
};

export function DeskFirstRun({
  onCoinbasePath,
  onStarterDesk,
  forceOpen = false,
  onForceOpenConsumed,
}: Props) {
  const [open, setOpen] = useState(() => readFlag() === null);
  const [step, setStep] = useState<Step>("welcome");

  useEffect(() => {
    if (!forceOpen) return;
    setStep("welcome");
    setOpen(true);
    onForceOpenConsumed?.();
  }, [forceOpen, onForceOpenConsumed]);

  const finish = useCallback((flag: "done" | "skipped") => {
    writeFlag(flag);
    setOpen(false);
  }, []);

  const pickCoinbase = useCallback(() => {
    onCoinbasePath();
    setStep("signer");
  }, [onCoinbasePath]);

  const pickStarter = useCallback(() => {
    onStarterDesk();
    setStep("signer");
  }, [onStarterDesk]);

  if (!open) return null;

  return (
    <div className="desk-first-run nodrag" role="dialog" aria-modal="true">
      <div className="desk-first-run-sheet">
        {step === "welcome" ? (
          <>
            <h2>Pulse Sandbox</h2>
            <p>
              This is a desk on <strong>your PC</strong> for PulseChain money
              moves. Your keys stay on your Trezor or browser wallet — this
              screen does not hold a seed.
            </p>
            <p className="hint law">
              Practice money = fake local test only. Never use it for real
              funds.
            </p>
            <button
              type="button"
              className="primary desk-first-run-primary"
              onClick={() => setStep("path")}
            >
              Continue
            </button>
          </>
        ) : null}

        {step === "path" ? (
          <>
            <h2>Where are you starting?</h2>
            <p>Pick one. We put the right boards on the desk for you.</p>
            <div className="desk-first-run-paths">
              <button
                type="button"
                className="desk-first-run-card primary"
                onClick={pickCoinbase}
              >
                <strong>I buy on Coinbase / Kraken</strong>
                <span>
                  Phone buy → Ethereum → bridge → Pulse. Puts that path on the
                  map.
                </span>
              </button>
              <button
                type="button"
                className="desk-first-run-card primary"
                onClick={pickStarter}
              >
                <strong>I already have Pulse</strong>
                <span>
                  Starter boards: swaps, bag, stats, HEX, Trezor — ready to
                  explore.
                </span>
              </button>
            </div>
            <button
              type="button"
              className="ghost desk-first-run-skip"
              onClick={() => finish("skipped")}
            >
              Just looking — skip for now
            </button>
          </>
        ) : null}

        {step === "signer" ? (
          <>
            <h2>Connect a signer</h2>
            <p>
              You need an address before quotes or sends mean anything.
            </p>
            <ol className="desk-first-run-list">
              <li>
                Prefer cold: click the <strong>Trezor Wallet</strong> card →{" "}
                <strong>Get address</strong> (Suite must be open on this PC).
              </li>
              <li>
                Or use the top bar: <strong>Connect wallet</strong> (MetaMask /
                Rabby / etc.).
              </li>
              <li>
                Phone send / Coinbase → this desk: on the Trezor card tap{" "}
                <strong>Receive / QR</strong> (not the top bar).
              </li>
            </ol>
            <button
              type="button"
              className="primary desk-first-run-primary"
              onClick={() => setStep("ready")}
            >
              Got it
            </button>
          </>
        ) : null}

        {step === "ready" ? (
          <>
            <h2>You are ready</h2>
            <ul className="desk-first-run-list">
              <li>
                <strong>Clear-sign</strong> = read the preview before you
                confirm. If the middle of an address looks wrong, stop.
              </li>
              <li>
                <strong>Donate</strong> in the top bar is the tip jar (not your
                receive address).
              </li>
              <li>
                <strong>Update available</strong> is optional — nothing
                auto-swaps code under you.
              </li>
            </ul>
            <p className="hint law">
              Stuck later? Hit <strong>How?</strong> in the top bar anytime.
            </p>
            <button
              type="button"
              className="primary desk-first-run-primary"
              onClick={() => finish("done")}
            >
              Open the desk
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Top-bar control — reopens the coach. */
export function DeskHowButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="desk-how-btn"
      title="Show the first-run guide again"
      onClick={onOpen}
    >
      How?
    </button>
  );
}
