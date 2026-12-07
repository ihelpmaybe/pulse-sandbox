/**
 * Pulse testnet face — deploy SAND, open a PulseX pool, buy, then sell.
 * One signature at a time. Waits until the balance matches that step.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { type Address } from "viem";
import {
  BUY_PLS,
  LIQ_TOKEN,
  PULSE_TEST_CHAIN_ID,
  prepareAddLiquidity,
  prepareBuy,
  prepareSandboxApprove,
  prepareSandboxDeploy,
  prepareSell,
  quoteMinOut,
  readTestMarket,
  SELL_TOKEN,
  TEST_WPLS,
  testMarketReserve,
  TEST_MARKET_STORE,
  waitTestReceipt,
  type TestMarketBag,
  type TestMarketMove,
} from "../chain/testMarket";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { deskChainProfile } from "../modules/desk-chains";
import { confirmBroadcastLabel, missingSignerHint } from "../wallet/confirmCopy";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { TestLoopPanel } from "./TestLoopPanel";

type Stage = "need-pool" | "need-buy" | "need-sell" | "done";

const STORE = TEST_MARKET_STORE;

function loadSaved(owner: string): { token: Address; stage: Stage } | null {
  try {
    const raw = localStorage.getItem(`${STORE}:${owner.toLowerCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string; stage?: Stage };
    if (!parsed.token || !parsed.token.startsWith("0x")) return null;
    const stage = parsed.stage ?? "need-pool";
    return { token: parsed.token as Address, stage };
  } catch {
    return null;
  }
}

function saveSaved(owner: string, token: Address, stage: Stage) {
  localStorage.setItem(
    `${STORE}:${owner.toLowerCase()}`,
    JSON.stringify({ token, stage }),
  );
}

function clearSaved(owner: string) {
  localStorage.removeItem(`${STORE}:${owner.toLowerCase()}`);
}

export function TestMarketPanel() {
  const { chainId, rpcUrl, address, setDeskChain } = useDesk();
  const flow = useClearSignFlow();
  const onTest = chainId === PULSE_TEST_CHAIN_ID;
  const chain = deskChainProfile(chainId);
  const [token, setToken] = useState<Address | null>(null);
  const [stage, setStage] = useState<Stage>("need-pool");
  const [bag, setBag] = useState<TestMarketBag | null>(null);
  const [reserve, setReserve] = useState<bigint | null>(null);
  const [appliedHash, setAppliedHash] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [readAttempt, setReadAttempt] = useState(0);
  const bagRef = useRef<TestMarketBag | null>(null);
  const armed = useRef<TestMarketMove | null>(null);
  const tokenRef = useRef<Address | null>(null);

  const bagTick = flow.phase === "done" ? (flow.txHashes[0] ?? "done") : flow.phase;
  const pendingHash = flow.phase === "done" ? (flow.txHashes[0] ?? null) : null;
  const settling = pendingHash != null && pendingHash !== appliedHash;
  bagRef.current = bag;
  tokenRef.current = token;

  useEffect(() => {
    if (!address) {
      setToken(null);
      return;
    }
    const saved = loadSaved(address);
    setToken(saved?.token ?? null);
    setStage(saved?.stage ?? "need-pool");
  }, [address]);

  useEffect(() => {
    setReadError(null);
    if (!onTest || !address) {
      setBag(null);
      return;
    }
    if (flow.phase !== "idle" && flow.phase !== "done") return;
    let cancel = false;
    const hash = pendingHash;
    void (async () => {
      let nextToken = tokenRef.current;
      let nextStage = stage;
      if (hash && hash !== appliedHash) {
        const receipt = await waitTestReceipt(rpcUrl, hash);
        if (cancel) return;
        if (!receipt.ok) {
          setLocalError(receipt.error);
          setAppliedHash(hash);
          return;
        }
        if (receipt.status === "reverted") {
          setLocalError("That transaction reverted");
          setAppliedHash(hash);
          return;
        }
        const move = armed.current;
        if (move === "deploy" && receipt.contractAddress) {
          nextToken = receipt.contractAddress;
          nextStage = "need-pool";
          setToken(nextToken);
          setStage(nextStage);
          saveSaved(address, nextToken, nextStage);
        }
        const before = bagRef.current;
        let caught = false;
        let latest: TestMarketBag | null = null;
        for (let i = 0; i < 8; i += 1) {
          const read = await readTestMarket(rpcUrl, address as Address, nextToken);
          if (cancel) return;
          if (!read.ok) {
            setLocalError(read.error);
            setAppliedHash(hash);
            return;
          }
          latest = read.bag;
          caught =
            move === "deploy"
              ? read.bag.tokenCode
              : move === "approve-liq"
                ? read.bag.allowance >= LIQ_TOKEN
                : move === "liquidity"
                  ? read.bag.pairTokens > 0n
                  : move === "buy"
                    ? before != null && read.bag.tokenBal > before.tokenBal
                    : move === "approve-sell"
                      ? read.bag.allowance >= SELL_TOKEN
                      : move === "sell"
                        ? before != null && read.bag.tokenBal < before.tokenBal
                        : true;
          if (caught) break;
          await new Promise((r) => setTimeout(r, 1000));
        }
        if (latest) setBag(latest);
        if (move === "liquidity" && caught) nextStage = "need-buy";
        if (move === "buy" && caught) nextStage = "need-sell";
        if (move === "sell" && caught) nextStage = "done";
        if (nextToken && nextStage !== stage) {
          setStage(nextStage);
          saveSaved(address, nextToken, nextStage);
        }
        if (!latest?.tokenCode && move === "deploy") {
          setLocalError("Deploy landed but the coin has no code");
          clearSaved(address);
          setToken(null);
        } else if (!caught) {
          setLocalError("Balance has not caught up yet");
        } else {
          setLocalError(null);
        }
        setAppliedHash(hash);
        return;
      }
      const read = await readTestMarket(rpcUrl, address as Address, nextToken);
      if (cancel) return;
      if (!read.ok) {
        setBag(null);
        setReadError(read.error);
        return;
      }
      if (nextToken && !read.bag.tokenCode) {
        clearSaved(address);
        setToken(null);
        setStage("need-pool");
      }
      setBag(read.bag);
    })();
    return () => {
      cancel = true;
    };
  }, [address, appliedHash, bagTick, onTest, pendingHash, readAttempt, rpcUrl, flow.phase, stage, token]);

  const hasPool = (bag?.pairTokens ?? 0n) > 0n;
  const liveStage: Stage = !bag?.tokenCode
    ? "need-pool"
    : !hasPool
      ? "need-pool"
      : stage === "done" || stage === "need-sell"
        ? stage
        : "need-buy";

  const step: TestMarketMove | "wait" | "done" = settling || !bag
    ? address && onTest
      ? "wait"
      : "deploy"
    : !bag.tokenCode
      ? "deploy"
      : liveStage === "need-pool"
        ? bag.allowance >= LIQ_TOKEN
          ? "liquidity"
          : "approve-liq"
        : liveStage === "need-buy"
          ? "buy"
          : liveStage === "need-sell"
            ? bag.allowance >= SELL_TOKEN
              ? "sell"
              : "approve-sell"
            : "done";

  useEffect(() => {
    if (!onTest || step === "wait" || step === "done") {
      setReserve(null);
      return;
    }
    let cancel = false;
    void testMarketReserve(rpcUrl, step).then((wei) => {
      if (!cancel) setReserve(wei);
    });
    return () => {
      cancel = true;
    };
  }, [onTest, rpcUrl, step]);

  const gasShort =
    bag != null && reserve != null && step !== "wait" && step !== "done" && bag.pls < reserve;

  const onArm = useCallback(async () => {
    setLocalError(null);
    if (!address) {
      setLocalError(missingSignerHint());
      return;
    }
    if (!token && step !== "deploy") {
      setLocalError("Deploy the coin first");
      return;
    }
    if (step === "wait" || step === "done") return;
    armed.current = step;
    if (step === "deploy") {
      flow.arm(prepareSandboxDeploy());
      return;
    }
    if (!token) return;
    if (step === "approve-liq" || step === "approve-sell") {
      const selling = step === "approve-sell";
      flow.arm(
        prepareSandboxApprove(
          token,
          selling ? SELL_TOKEN : LIQ_TOKEN,
          selling
            ? "Approve 1,000 SAND for the sell"
            : "Approve 100,000 SAND for the pool",
        ),
      );
      return;
    }
    if (step === "liquidity") {
      flow.arm(prepareAddLiquidity(token, address as Address));
      return;
    }
    const buying = step === "buy";
    const quoted = await quoteMinOut(
      rpcUrl,
      buying ? BUY_PLS : SELL_TOKEN,
      buying ? [TEST_WPLS, token] : [token, TEST_WPLS],
    );
    if (!quoted.ok) {
      setLocalError(quoted.error);
      return;
    }
    if (buying) {
      flow.arm(prepareBuy(token, address as Address, quoted.minOut));
      return;
    }
    flow.arm(prepareSell(token, address as Address, quoted.minOut));
  }, [address, flow, rpcUrl, step, token]);

  if (!onTest) {
    return (
      <div className="nodrag">
        <div className="meta">This runs on Pulse testnet, not mainnet.</div>
        <div className="hint">Desk is on {chain.label}.</div>
        <button type="button" className="primary" onClick={() => setDeskChain(PULSE_TEST_CHAIN_ID)}>
          Use Pulse testnet
        </button>
      </div>
    );
  }

  const label =
    step === "wait"
      ? "Reading wallet…"
      : step === "deploy"
        ? "Deploy Sandbox Coin"
        : step === "approve-liq" || step === "approve-sell"
          ? "Approve the router"
          : step === "liquidity"
            ? "Open the pool"
            : step === "buy"
              ? "Buy SAND"
              : step === "sell"
                ? "Sell SAND"
                : "Round trip done";

  return (
    <div className="nodrag">
      <div className="meta">Deploy a coin, open a PulseX pool, trade it with yourself.</div>
      <div className="hint">
        1 PLS + 100,000 SAND in the pool. Then buy with 0.2 PLS and sell 1,000 SAND.
        {token ? ` Coin ${token.slice(0, 8)}…` : ""}
      </div>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              className="primary"
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
            >
              {confirmBroadcastLabel(flow.addressSource, flow.phase === "signing")}
            </button>
            <button type="button" onClick={flow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : readError ? (
        <div className="hint warn" role="status">
          {readError}{" "}
          <button type="button" onClick={() => setReadAttempt((attempt) => attempt + 1)}>
            Retry wallet read
          </button>
        </div>
      ) : (
        step === "done" && token ? (
          <TestLoopPanel sand={token} />
        ) : (
          <button
            type="button"
            className="primary"
            disabled={step === "wait" || gasShort || !address}
            onClick={() => void onArm()}
          >
            {label}
          </button>
        )
      )}
      {gasShort && !flow.preview ? (
        <div className="hint warn">Not enough test PLS for this step and the ones after it.</div>
      ) : null}
      {localError || flow.error ? (
        <div className="hint warn">{localError || flow.error}</div>
      ) : null}
      {flow.phase === "done" && flow.txHashes[0] ? (
        <div className="hint">Landed {flow.txHashes[0].slice(0, 10)}…</div>
      ) : null}
      <details>
        <summary>Details</summary>
        <div className="hint">
          Supply 1,000,000 SAND. Pool uses the testnet PulseX router.
          {bag ? ` PLS now ${(Number(bag.pls) / 1e18).toFixed(4)}.` : ""}
        </div>
      </details>
    </div>
  );
}
