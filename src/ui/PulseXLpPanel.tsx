import { useCallback, useEffect, useMemo, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import type { Address } from "viem";
import { useDesk } from "../desk/DeskContext";
import { PULSEX_LP_MODULE } from "../modules/pulsex-lp";
import {
  formatUnits,
  lpTokens,
  parseAmount,
  prepareRemoveLiquidityETH,
  quoteRemoveLiquidityEthAmounts,
} from "../chain/pulsexLp";
import { preparePulsexAddPairPlan } from "../chain/actions/pulsexLpAdd";
import { preparedToPlan } from "../chain/actions/preparedToPlan";
import { quoteTokenForWpls, quoteTokenPair } from "../chain/pulsexPoolRead";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { deskCanBroadcast } from "../lab/signDeskTx";
import { lawBroadcastLine } from "../wallet/confirmCopy";
import { signerSourceLabel } from "../wallet/signerLabel";
import { LabRpcChainWarn } from "./LabRpcChainWarn";
import { PulseXLpFarmSection } from "./PulseXLpFarmSection";
import { PulseXLpPoolStrip } from "./PulseXLpPoolStrip";
import {
  PulseXLpAddPlsActions,
  PulseXLpAddPlsSummary,
} from "./PulseXLpAddPlsSection";
import { usePulseXLpAddPls } from "./usePulseXLpAddPls";
import { usePulseXLpPoolRead } from "./usePulseXLpPoolRead";
import {
  PulseXLpRemoveActions,
  PulseXLpRemoveAmount,
  PulseXLpRemoveFeedback,
  PulseXLpRemoveTxHashes,
} from "./PulseXLpRemoveSection";
import {
  PulseXLpTokenPairActions,
  PulseXLpTokenPairAmountB,
  PulseXLpTokenPairFeedback,
  PulseXLpTokenPairTokenB,
} from "./PulseXLpTokenPairSection";
import { PulseXLpTokenSelect } from "./PulseXLpTokenSelect";

type LpMode = "add" | "remove";
type AddPairKind = "pls" | "token";

export function PulseXLpPanel() {
  const { rpcUrl, address, addressSource, derivationPath, chainId } = useDesk();
  const { updateNodeData } = useReactFlow();
  const removeFlow = useClearSignFlow();
  const addPairFlow = useClearSignFlow();
  const tokens = useMemo(() => lpTokens(), []);
  const [lpMode, setLpMode] = useState<LpMode>("add");
  const [addKind, setAddKind] = useState<AddPairKind>("pls");
  const [tokenId, setTokenId] = useState(tokens[0]?.id ?? "hex");
  const [tokenBId, setTokenBId] = useState(tokens[1]?.id ?? "plsdc");
  const [plsHuman, setPlsHuman] = useState("10000");
  const [tokenHuman, setTokenHuman] = useState("100");
  const [tokenBHuman, setTokenBHuman] = useState("100");
  const [lpHuman, setLpHuman] = useState("");
  const [slippageBps, setSlippageBps] = useState(500);
  const [error, setError] = useState<string | null>(null);

  const token = tokens.find((c) => c.id === tokenId) ?? tokens[0];
  const tokenB = tokens.find((c) => c.id === tokenBId) ?? tokens[1];

  const onPoolError = useCallback((msg: string | null) => setError(msg), []);
  const poolRead = usePulseXLpPoolRead({
    rpcUrl, lpMode, addKind, token, tokenB, onError: onPoolError,
  });
  const {
    pool, tokenPair, poolStatus, poolAt, liqUsd, nineMmUsd, poolStale, refreshPool,
  } = poolRead;

  const onAddPlsError = useCallback((msg: string | null) => setError(msg), []);

  const addPls = usePulseXLpAddPls({
    rpcUrl, address, addressSource, derivationPath, chainId,
    token, plsHuman, tokenHuman, slippageBps, onError: onAddPlsError,
  });

  const runRemovePreview = useCallback(() => {
    if (!address || !token || !pool?.ok) {
      setError(!address ? "Set a signer" : "need pool + token");
      return;
    }
    const liquidity = parseAmount(lpHuman, 18);
    if (liquidity === null || liquidity <= 0n) {
      setError("bad LP amount");
      return;
    }
    const quoted = quoteRemoveLiquidityEthAmounts({
      liquidity,
      totalSupply: pool.pool.totalSupply,
      tokenReserve: pool.pool.tokenReserve,
      wplsReserve: pool.pool.wplsReserve,
      slippageBps,
    });
    if (!quoted) {
      setError("cannot size remove mins from pool reserves");
      return;
    }
    const prepared = prepareRemoveLiquidityETH({
      token,
      pair: pool.pool.pair as Address,
      liquidity,
      recipient: address as Address,
      amountTokenMin: quoted.amountTokenMin,
      amountEthMin: quoted.amountEthMin,
      slippageBps,
    });
    const minTok = formatUnits(quoted.amountTokenMin, token.decimals, 6);
    const minPls = formatUnits(quoted.amountEthMin, 18, 6);
    const plan = preparedToPlan(
      "dex.pulsex.lp.remove",
      `Remove LP · ${token.symbol}/PLS`,
      prepared,
      `removeLiquidityETH · ${token.symbol} · min ${minTok} ${token.symbol} / ${minPls} PLS`,
      `Approve LP for Router02`,
    );
    removeFlow.arm(plan);
    setError(null);
  }, [address, lpHuman, pool, removeFlow, slippageBps, token]);

  const applyReserveQuote = useCallback(() => {
    if (!pool?.ok || !token) return;
    const plsWei = parseAmount(plsHuman, 18);
    if (plsWei === null || plsWei <= 0n) {
      setError("bad PLS amount for quote");
      return;
    }
    const tokenWei = quoteTokenForWpls(
      plsWei,
      pool.pool.wplsReserve,
      pool.pool.tokenReserve,
    );
    setTokenHuman(formatUnits(tokenWei, token.decimals, 8));
    setError(null);
  }, [plsHuman, pool, token]);

  const applyPairQuote = useCallback(() => {
    if (!tokenPair || !token || !tokenB) return;
    const amountA = parseAmount(tokenHuman, token.decimals);
    if (amountA === null || amountA <= 0n) {
      setError("bad amount for token A");
      return;
    }
    const aLc = token.address.toLowerCase();
    let reserveIn = 0n;
    let reserveOut = 0n;
    if (tokenPair.token0.toLowerCase() === aLc) {
      reserveIn = tokenPair.reserve0;
      reserveOut = tokenPair.reserve1;
    } else if (tokenPair.token1.toLowerCase() === aLc) {
      reserveIn = tokenPair.reserve1;
      reserveOut = tokenPair.reserve0;
    } else {
      setError("token A not in pair");
      return;
    }
    const amountB = quoteTokenPair(amountA, reserveIn, reserveOut);
    setTokenBHuman(formatUnits(amountB, tokenB.decimals, 8));
    setError(null);
  }, [token, tokenB, tokenHuman, tokenPair]);

  const runAddPairPreview = useCallback(() => {
    if (!address || !token || !tokenB || !tokenPair) {
      setError(!address ? "Set a signer" : "need pool + tokens");
      return;
    }
    if (token.id === tokenB.id) {
      setError("pick two different tokens");
      return;
    }
    const amountA = parseAmount(tokenHuman, token.decimals);
    const amountB = parseAmount(tokenBHuman, tokenB.decimals);
    if (amountA === null || amountB === null || amountA <= 0n || amountB <= 0n) {
      setError("bad amounts");
      return;
    }
    const plan = preparePulsexAddPairPlan({
      tokenA: token,
      tokenB,
      amountADesired: amountA,
      amountBDesired: amountB,
      recipient: address as Address,
      slippageBps,
    });
    addPairFlow.arm(plan);
    setError(null);
  }, [
    address,
    addPairFlow,
    slippageBps,
    token,
    tokenB,
    tokenBHuman,
    tokenHuman,
    tokenPair,
  ]);

  const canBroadcast = deskCanBroadcast({
    addressSource,
    rpcUrl,
    from: address,
  });

  const reserveLine = useMemo(() => {
    if (!pool?.ok || !token) return null;
    const pls = formatUnits(pool.pool.wplsReserve, 18, 4);
    const tok = formatUnits(pool.pool.tokenReserve, token.decimals, 4);
    return `${pls} WPLS · ${tok} ${token.symbol}`;
  }, [pool, token]);

  const defaultLpToken = pool?.ok ? pool.pool.pair : null;

  useEffect(() => {
    const pair =
      pool?.ok
        ? pool.pool.pair
        : tokenPair?.pair
          ? tokenPair.pair
          : null;
    updateNodeData(PULSEX_LP_MODULE.id, {
      pairAddress: pair,
    });
  }, [pool, tokenPair, updateNodeData]);

  const { clearPreview: clearAddPlsPreview } = addPls;
  const { cancel: cancelAddPair } = addPairFlow;
  const { cancel: cancelRemove } = removeFlow;

  useEffect(() => {
    clearAddPlsPreview();
    cancelAddPair();
    cancelRemove();
  }, [
    lpMode, addKind, tokenId, tokenBId, plsHuman, tokenHuman, tokenBHuman,
    lpHuman, address, chainId, clearAddPlsPreview, cancelAddPair, cancelRemove,
  ]);

  const txHash = addPls.txHash;

  return (
    <div className="pulsex-trade nodrag">
      <div className="hint law">
        Clear-sign add / remove for one pair · LP token is the pair address
        between wallet and pool
      </div>
      <div className="title-row" style={{ gap: 6 }}>
        <button
          type="button"
          className={lpMode === "add" ? "active" : ""}
          onClick={() => setLpMode("add")}
        >
          Add
        </button>
        <button
          type="button"
          className={lpMode === "remove" ? "active" : ""}
          onClick={() => setLpMode("remove")}
        >
          Remove
        </button>
      </div>
      {lpMode === "add" ? (
        <div className="title-row" style={{ gap: 6, marginBottom: 6 }}>
          <button
            type="button"
            className={addKind === "pls" ? "active" : ""}
            onClick={() => setAddKind("pls")}
          >
            vs PLS
          </button>
          <button
            type="button"
            className={addKind === "token" ? "active" : ""}
            onClick={() => setAddKind("token")}
          >
            Token pair
          </button>
        </div>
      ) : null}

      <label>
        {lpMode === "add" && addKind === "token" ? "Token A" : "Pair token (vs PLS)"}
        <PulseXLpTokenSelect
          tokens={tokens}
          value={token?.id ?? ""}
          onChange={setTokenId}
        />
      </label>

      {lpMode === "add" && addKind === "token" ? (
        <PulseXLpTokenPairTokenB
          tokens={tokens}
          tokenBId={tokenB?.id ?? ""}
          onTokenBIdChange={setTokenBId}
        />
      ) : null}

      <PulseXLpPoolStrip
        pairLabel={
          pool?.ok
            ? `${pool.pool.pair.slice(0, 8)}…${pool.pool.pair.slice(-4)}`
            : poolStatus
        }
        fullPair={pool?.ok ? pool.pool.pair : undefined}
        poolStatus={poolStatus}
        poolAt={poolAt}
        poolStale={poolStale}
        poolOk={Boolean(pool?.ok)}
        reserveLine={reserveLine}
        liqUsd={liqUsd}
        nineMmUsd={nineMmUsd}
        token={token}
        onRefresh={refreshPool}
      />

      {lpMode === "add" ? (
        <>
          {addKind === "pls" ? (
            <label className="amount-label">
              PLS
              <input
                value={plsHuman}
                onChange={(e) => setPlsHuman(e.target.value)}
                inputMode="decimal"
                placeholder="0.0"
              />
            </label>
          ) : null}

          <label className="amount-label">
            {addKind === "token"
              ? `${token?.symbol ?? "Token A"}`
              : (token?.symbol ?? "Token")}
            <input
              value={tokenHuman}
              onChange={(e) => setTokenHuman(e.target.value)}
              inputMode="decimal"
              placeholder="0.0"
            />
          </label>

          {addKind === "token" ? (
            <PulseXLpTokenPairAmountB
              symbol={tokenB?.symbol ?? "Token B"}
              tokenBHuman={tokenBHuman}
              onTokenBHumanChange={setTokenBHuman}
            />
          ) : null}

        </>
      ) : (
        <PulseXLpRemoveAmount
          lpHuman={lpHuman}
          onLpHumanChange={setLpHuman}
        />
      )}

      <label className="slip-label">
        Slippage tolerance
        <select
          value={slippageBps}
          disabled={[addPls.phase, addPairFlow.phase, removeFlow.phase].includes("signing")}
          onChange={(e) => {
            addPls.clearPreview();
            addPairFlow.cancel();
            removeFlow.cancel();
            setSlippageBps(Number(e.target.value));
          }}
        >
          <option value={0}>0% (exact amounts)</option>
          <option value={100}>1%</option>
          <option value={500}>5%</option>
          <option value={1000}>10% (wide)</option>
        </select>
      </label>

      <LabRpcChainWarn />

      {!address ? (
        <div className="hint warn">
          Set Browser wallet or Practice money in top bar · or export address from Wallet module
        </div>
      ) : (
        <div className="hint addr-live">
          signer {signerSourceLabel(addressSource)} · {address.slice(0, 8)}…
          {address.slice(-4)}
        </div>
      )}

      {lpMode === "add" && addKind === "pls" ? (
        <PulseXLpAddPlsSummary
          signPreview={addPls.signPreview}
          addressSource={addressSource}
        />
      ) : null}

      {lpMode === "add" && addKind === "token" ? (
        <PulseXLpTokenPairFeedback addPairFlow={addPairFlow} />
      ) : null}

      {lpMode === "remove" ? (
        <PulseXLpRemoveFeedback removeFlow={removeFlow} />
      ) : null}

      {error ? <div className="hint err">{error}</div> : null}
      {removeFlow.error ? (
        <div className="hint err">{removeFlow.error}</div>
      ) : null}
      {addPairFlow.error ? (
        <div className="hint err">{addPairFlow.error}</div>
      ) : null}
      {txHash ? (
        <a
          className="hint addr-live"
          href={`https://scan.pulsechain.com/tx/${txHash}`}
          target="_blank"
          rel="noreferrer"
        >
          tx {txHash.slice(0, 10)}…
        </a>
      ) : null}
      <PulseXLpRemoveTxHashes removeFlow={removeFlow} />

      <div className="swap-actions">
        {lpMode === "add" ? (
          addKind === "token" ? (
            <PulseXLpTokenPairActions
              address={address}
              hasTokenPair={Boolean(tokenPair)}
              addPairFlow={addPairFlow}
              onQuoteRatio={() => applyPairQuote()}
              onBuildPreview={runAddPairPreview}
            />
          ) : (
            <PulseXLpAddPlsActions
              address={address}
              addressSource={addressSource}
              poolOk={Boolean(pool?.ok)}
              phase={addPls.phase}
              canBroadcast={addPls.canBroadcast}
              onQuoteRatio={() => applyReserveQuote()}
              onBuildPreview={() => void addPls.runAdd()}
              onConfirmSign={() => void addPls.runConfirmSign()}
              onClearPreview={addPls.clearPreview}
            />
          )
        ) : (
          <PulseXLpRemoveActions
            address={address}
            poolOk={Boolean(pool?.ok)}
            removeFlow={removeFlow}
            onPreviewRemove={runRemovePreview}
          />
        )}
      </div>
      <div className="hint law">
        Factory v2 getPair → reserves ·{" "}
        {lawBroadcastLine(addressSource, canBroadcast) ||
          "attach signer to broadcast"}
      </div>

      <PulseXLpFarmSection defaultLpToken={defaultLpToken} />
    </div>
  );
}
