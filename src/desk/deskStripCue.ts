/**
 * Top-bar sentence. On Pulse mainnet the fee map still leads.
 * On any other chain, mainnet DEX stamps are the wrong next step.
 */
import { TEST_LOOP_STORE, type LoopSaved } from "../chain/testLoop";
import { PULSE_TEST_CHAIN_ID, TEST_MARKET_STORE } from "../chain/testMarket";
import { PULSECHAIN } from "../modules/pulsechain";
import type { DeskFeeTally } from "./deskFeeTallyTypes";

const MAINNET_WAIT = "mainnet cards wait for PulseChain";

/** Network node + strip — PulseX / Piteas / 9mm stay on mainnet (369). */
export const deskMainnetDexWaitHint = {
  text: MAINNET_WAIT,
  title:
    "PulseX, Piteas, and 9mm quote Pulse mainnet. They stay off until the desk is on PulseChain.",
} as const;

function readJson(key: string): unknown {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

/** What this address already finished on the testnet, if the desk saved it. */
export function testSessionFace(
  chainId: number,
  address: string | null,
): string | null {
  if (chainId !== PULSE_TEST_CHAIN_ID || !address) return null;
  const owner = address.toLowerCase();
  const loop = readJson(`${TEST_LOOP_STORE}:${owner}`);
  if (loop && typeof loop === "object") {
    const saved = loop as Partial<LoopSaved>;
    if (saved.complete) {
      return "test loop finished · both pools stay open";
    }
    if (
      saved.tax &&
      saved.badge &&
      saved.bought &&
      saved.sold &&
      saved.exact &&
      saved.sent
    ) {
      return "test loop · revoke approvals to finish";
    }
    if (saved.lpStart || saved.tax) return "test loop in progress";
  }
  const market = readJson(`${TEST_MARKET_STORE}:${owner}`);
  if (market && typeof market === "object") {
    const saved = market as { token?: string; stage?: string };
    if (saved.token && saved.stage === "done") return "SAND round trip done";
    if (saved.token) return "test market in progress";
  }
  return null;
}

export function deskStripCue(
  chainId: number,
  address: string | null,
  tally: DeskFeeTally,
): { text: string; title: string } {
  if (chainId === PULSECHAIN.chainId) {
    if (!tally.found) return { text: "", title: tally.title };
    return {
      text: [tally.nextHop, tally.face].filter(Boolean).join(" · "),
      title: tally.title,
    };
  }
  const session = testSessionFace(chainId, address);
  const lead =
    session ??
    (chainId === PULSE_TEST_CHAIN_ID
      ? "test market is the live trade on this chain"
      : null);
  return {
    text: [lead, MAINNET_WAIT].filter(Boolean).join(" · "),
    title:
      "PulseX, Piteas, and 9mm quote Pulse mainnet. They stay off until the desk is on PulseChain.",
  };
}
