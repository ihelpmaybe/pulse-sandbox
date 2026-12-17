/**
 * ENTRY-BREAK corridor — honest Trezor spine after Wallet + PulseX land on the map.
 * Suite → Init Connect → Get address → re-Quote → Swap (Connect path; local test wallets stay preview-only).
 */
import { useCallback, useMemo, useState } from "react";
import type { Node } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import { requestDeskQuote } from "../desk/deskQuoteBus";
import { PULSECHAIN } from "../modules/pulsechain";
import { isSuiteConnectInited } from "../trezor/suiteConnect";

const DISMISS_KEY = "pulse-sandbox.entryBreak.v1";

type Props = {
  nodes: Node[];
  onFocusModules: (ids: string[]) => void;
};

function hasModule(nodes: Node[], id: string): boolean {
  return nodes.some((n) => n.id === id);
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  try {
    localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* quota */
  }
}

export function EntryBreakFirstRunStrip({ nodes, onFocusModules }: Props) {
  const { chainId, address, addressSource } = useDesk();
  const [dismissed, setDismissed] = useState(readDismissed);

  const eligible = useMemo(() => {
    if (dismissed || chainId !== PULSECHAIN.chainId) return false;
    return hasModule(nodes, "trade-pulsex") && hasModule(nodes, "trezor-wallet");
  }, [chainId, dismissed, nodes]);

  const suiteOnMap = useMemo(() => hasModule(nodes, "trezor-suite"), [nodes]);
  const connectReady = isSuiteConnectInited();
  const trezorAddress =
    Boolean(address) && addressSource === "trezor";

  const steps = useMemo(
    () => [
      {
        id: "suite",
        label: "Trezor Suite on the map",
        detail: suiteOnMap
          ? "Suite tile is on the canvas"
          : "Add Trezor Suite from the Wallet shelf (Wallet pulls it in)",
        done: suiteOnMap,
        focus: ["trezor-suite"] as string[],
      },
      {
        id: "connect",
        label: "Start Trezor Connect (real)",
        detail: connectReady
          ? "Connect is ready — use Restart only if you need a fresh session"
          : "On the Suite tile, press Start Trezor Connect (not Lab HD)",
        done: connectReady,
        focus: ["trezor-suite"] as string[],
      },
      {
        id: "address",
        label: "Get address on Wallet",
        detail: trezorAddress
          ? "Desk signer is Trezor (Connect → device export)"
          : "On Trezor Wallet, export an address — confirm on the device",
        done: trezorAddress,
        focus: ["trezor-wallet"] as string[],
      },
      {
        id: "quote",
        label: "Quote again on PulseX",
        detail:
          "Gas estimate fills after a Trezor address is linked; quotes work without one",
        done: false,
        focus: ["trade-pulsex"] as string[],
      },
      {
        id: "swap",
        label: "Swap (Trezor)",
        detail:
          "Review the router call on PulseX, then sign on device — Lab HD stays dry-run only",
        done: false,
        focus: ["trade-pulsex"] as string[],
      },
    ],
    [connectReady, suiteOnMap, trezorAddress],
  );

  const spineDone = suiteOnMap && connectReady && trezorAddress;

  const dismiss = useCallback(() => {
    writeDismissed();
    setDismissed(true);
  }, []);

  if (!eligible) return null;

  return (
    <div className="desk-first-run" role="dialog" aria-labelledby="entry-break-title">
      <div className="desk-first-run-sheet nodrag">
        <h2 id="entry-break-title">First swap on PulseX (Trezor)</h2>
        <p>
          You can quote without a wallet. <strong>Swap (Trezor)</strong> needs Suite,
          Connect, and an address from the device — not Lab HD or paste-only signers.
        </p>
        <ol className="desk-first-run-list">
          {steps.map((step, index) => (
            <li key={step.id}>
              <strong>
                {step.done ? "✓ " : `${index + 1}. `}
                {step.label}
              </strong>
              {" — "}
              {step.detail}
            </li>
          ))}
        </ol>
        <div className="desk-first-run-paths">
          <button
            type="button"
            className="desk-first-run-card"
            onClick={() => onFocusModules(["trezor-suite"])}
          >
            <strong>Focus Suite</strong>
            <span>Init Connect on the Suite tile</span>
          </button>
          <button
            type="button"
            className="desk-first-run-card"
            onClick={() => onFocusModules(["trezor-wallet"])}
          >
            <strong>Focus Wallet</strong>
            <span>Get address → Trezor confirm on device</span>
          </button>
          <button
            type="button"
            className="desk-first-run-card"
            onClick={() => {
              requestDeskQuote("trade-pulsex");
              onFocusModules(["trade-pulsex"]);
            }}
          >
            <strong>Re-quote PulseX</strong>
            <span>Refresh quote + gas after Trezor address lands</span>
          </button>
        </div>
        <button
          type="button"
          className="primary desk-first-run-primary"
          onClick={() => onFocusModules(["trade-pulsex"])}
        >
          Open PulseX for Swap (Trezor)
        </button>
        <button type="button" className="desk-first-run-skip" onClick={dismiss}>
          {spineDone ? "Got it — hide this strip" : "Skip for now"}
        </button>
      </div>
    </div>
  );
}