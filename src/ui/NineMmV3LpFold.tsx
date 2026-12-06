/** 9mm V3 CL LP — Action Kit fold (mint / increase / decrease / collect). */
import { useCallback, useMemo, useState } from "react";
import type { Address } from "viem";
import {
  prepareNineMmV3CollectPlan,
  prepareNineMmV3DecreasePlan,
  prepareNineMmV3IncreasePlan,
  prepareNineMmV3MintPlan,
} from "../chain/actions/nineMmLp";
import {
  NINE_MM_V3_FEE_TIERS,
  NINE_MM_V3_NPM,
  nineMmLpCoins,
  parseAmount,
} from "../chain/nineMmLp";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { useDesk } from "../desk/DeskContext";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

type LpOp = "mint" | "increase" | "decrease" | "collect";

export function NineMmV3LpFold() {
  const { address } = useDesk();
  const flow = useClearSignFlow();
  const coins = useMemo(() => nineMmLpCoins(), []);
  const [op, setOp] = useState<LpOp>("mint");
  const [tokenAId, setTokenAId] = useState("wpls");
  const [tokenBId, setTokenBId] = useState("hex");
  const [fee, setFee] = useState(500);
  const [tickLower, setTickLower] = useState("-887220");
  const [tickUpper, setTickUpper] = useState("887220");
  const [amountA, setAmountA] = useState("");
  const [amountB, setAmountB] = useState("");
  const [tokenId, setTokenId] = useState("");
  const [liquidity, setLiquidity] = useState("");
  const [slippageBps, setSlippageBps] = useState(100);

  const tokenA = coins.find((c) => c.id === tokenAId) ?? coins[0];
  const tokenB =
    coins.find((c) => c.id === tokenBId) ??
    coins.find((c) => c.id !== tokenA?.id) ??
    coins[1];

  const arm = useCallback(() => {
    if (!address) {
      flow.setError("Set signer — Practice money or Wallet");
      return;
    }
    const recipient = address as Address;
    const slip = slippageBps;

    if (op === "mint") {
      if (!tokenA || !tokenB) {
        flow.setError("pick tokens");
        return;
      }
      const a = parseAmount(amountA, tokenA.decimals);
      const b = parseAmount(amountB, tokenB.decimals);
      if (a === null || b === null || (a <= 0n && b <= 0n)) {
        flow.setError("bad amounts");
        return;
      }
      const tl = Number(tickLower);
      const tu = Number(tickUpper);
      if (!Number.isFinite(tl) || !Number.isFinite(tu)) {
        flow.setError("ticks must be integers");
        return;
      }
      const plan = prepareNineMmV3MintPlan({
        tokenA,
        tokenB,
        amountA: a,
        amountB: b,
        fee,
        tickLower: tl,
        tickUpper: tu,
        recipient,
        slippageBps: slip,
      });
      if ("error" in plan) {
        flow.setError(plan.error);
        return;
      }
      flow.arm(plan);
      return;
    }

    const idRaw = tokenId.trim();
    if (!/^\d+$/.test(idRaw)) {
      flow.setError("position tokenId (decimal NFT id)");
      return;
    }
    const tid = BigInt(idRaw);

    if (op === "increase") {
      if (!tokenA || !tokenB) {
        flow.setError("pick token0/token1 (same as position)");
        return;
      }
      const a0 = parseAmount(amountA, tokenA.decimals);
      const a1 = parseAmount(amountB, tokenB.decimals);
      if (a0 === null || a1 === null) {
        flow.setError("bad amounts");
        return;
      }
      const plan = prepareNineMmV3IncreasePlan({
        tokenId: tid,
        token0: tokenA,
        token1: tokenB,
        amount0Desired: a0,
        amount1Desired: a1,
        recipient,
        slippageBps: slip,
      });
      if ("error" in plan) {
        flow.setError(plan.error);
        return;
      }
      flow.arm(plan);
      return;
    }

    if (op === "decrease") {
      const liq = parseAmount(liquidity, 0);
      if (liq === null || liq <= 0n) {
        flow.setError("liquidity uint128 (raw)");
        return;
      }
      const plan = prepareNineMmV3DecreasePlan({ tokenId: tid, liquidity: liq });
      if ("error" in plan) {
        flow.setError(plan.error);
        return;
      }
      flow.arm(plan);
      return;
    }

    const plan = prepareNineMmV3CollectPlan({ tokenId: tid, recipient });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [
    address,
    amountA,
    amountB,
    fee,
    flow,
    liquidity,
    op,
    slippageBps,
    tickLower,
    tickUpper,
    tokenA,
    tokenB,
    tokenId,
  ]);

  return (
    <details className="nine-mm-v3-lp nodrag" open>
      <summary>V3 LP · clear-sign (NPM)</summary>
      <div className="hint law">
        NPM {NINE_MM_V3_NPM.slice(0, 8)}… · use WPLS not native PLS · ticks from
        9mm app / pulselimit
      </div>
      <div className="nine-mm-lp-grid">
        <label className="hint">
          Op
          <select value={op} onChange={(e) => setOp(e.target.value as LpOp)}>
            <option value="mint">Mint</option>
            <option value="increase">Increase</option>
            <option value="decrease">Decrease</option>
            <option value="collect">Collect</option>
          </select>
        </label>
        {(op === "mint" || op === "increase") && (
          <>
            <label className="hint">
              Token A
              <select
                value={tokenAId}
                onChange={(e) => setTokenAId(e.target.value)}
              >
                {coins.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.symbol}
                  </option>
                ))}
              </select>
            </label>
            <label className="hint">
              Token B
              <select
                value={tokenBId}
                onChange={(e) => setTokenBId(e.target.value)}
              >
                {coins
                  .filter((c) => c.id !== tokenAId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.symbol}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        {op === "mint" ? (
          <>
            <label className="hint">
              Fee tier
              <select
                value={fee}
                onChange={(e) => setFee(Number(e.target.value))}
              >
                {NINE_MM_V3_FEE_TIERS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="hint">
              tickLower
              <input
                value={tickLower}
                onChange={(e) => setTickLower(e.target.value)}
                spellCheck={false}
              />
            </label>
            <label className="hint">
              tickUpper
              <input
                value={tickUpper}
                onChange={(e) => setTickUpper(e.target.value)}
                spellCheck={false}
              />
            </label>
          </>
        ) : null}
        {op !== "mint" ? (
          <label className="hint">
            Position NFT id
            <input
              value={tokenId}
              onChange={(e) => setTokenId(e.target.value)}
              placeholder="from app / scan"
              spellCheck={false}
            />
          </label>
        ) : null}
        {op === "decrease" ? (
          <label className="hint">
            Liquidity (raw uint128)
            <input
              value={liquidity}
              onChange={(e) => setLiquidity(e.target.value)}
              spellCheck={false}
            />
          </label>
        ) : null}
        {op === "mint" || op === "increase" ? (
          <>
            <label className="hint">
              Amount A
              <input
                value={amountA}
                onChange={(e) => setAmountA(e.target.value)}
                placeholder="0.0"
              />
            </label>
            <label className="hint">
              Amount B
              <input
                value={amountB}
                onChange={(e) => setAmountB(e.target.value)}
                placeholder="0.0"
              />
            </label>
            <label className="hint">
              Slippage bps
              <input
                value={slippageBps}
                onChange={(e) => setSlippageBps(Number(e.target.value) || 0)}
              />
            </label>
          </>
        ) : null}
      </div>
      <button type="button" onClick={arm}>
        Preview LP
      </button>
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
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
            >
              {flow.phase === "signing"
                ? flow.signingFace ?? "Signing…"
                : "Confirm"}
            </button>
            <button type="button" onClick={flow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
    </details>
  );
}