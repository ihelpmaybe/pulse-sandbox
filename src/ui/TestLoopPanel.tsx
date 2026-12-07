/**
 * The long testnet loop. One signature at a time, after the plain SAND round trip.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { type Address } from "viem";
import { readFairGasPrice } from "../chain/fairGasPrice";
import {
  EMPTY_LOOP,
  TAX_BUY,
  TAX_LIQ,
  TAX_SELL,
  WPLS_LIQ,
  exactValue,
  loopLabel,
  loopRevokesClear,
  loopValue,
  nextLoopStep,
  planAddTax,
  planApproveLp,
  planApproveTaxFor,
  planApproveTaxSell,
  planApproveWpls,
  planBurn,
  planBuyTax,
  planDeployBadge,
  planDeployTax,
  planExact,
  planMint,
  planRemove,
  planRevoke,
  planSellTax,
  planTransferBadge,
  planWrap,
  pullAmount,
  readLoop,
  TEST_LOOP_STORE,
  removalMins,
  supportingMin,
  type LoopBag,
  type LoopSaved,
  type LoopStep,
} from "../chain/testLoop";
import { TEST_WPLS, waitTestReceipt } from "../chain/testMarket";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { confirmBroadcastLabel } from "../wallet/confirmCopy";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

const STORE = TEST_LOOP_STORE;

function loadSaved(owner: string): LoopSaved {
  try {
    const raw = localStorage.getItem(`${STORE}:${owner.toLowerCase()}`);
    if (!raw) return { ...EMPTY_LOOP };
    return { ...EMPTY_LOOP, ...(JSON.parse(raw) as Partial<LoopSaved>) };
  } catch {
    return { ...EMPTY_LOOP };
  }
}

function saveSaved(owner: string, saved: LoopSaved) {
  const prior = loadSaved(owner);
  const keepStart =
    prior.lpStart && saved.lpStart && BigInt(prior.lpStart) > BigInt(saved.lpStart)
      ? prior.lpStart
      : (saved.lpStart ?? prior.lpStart);
  const merged: LoopSaved = {
    lpStart: keepStart,
    tax: saved.tax ?? prior.tax,
    badge: saved.badge ?? prior.badge,
    bought: saved.bought || prior.bought,
    sold: saved.sold || prior.sold,
    exact: saved.exact || prior.exact,
    sent: saved.sent || prior.sent,
  };
  localStorage.setItem(`${STORE}:${owner.toLowerCase()}`, JSON.stringify(merged));
}

export function TestLoopPanel({ sand }: { sand: Address }) {
  const { rpcUrl, address } = useDesk();
  const flow = useClearSignFlow();
  const [saved, setSaved] = useState<LoopSaved>(() =>
    address ? loadSaved(address) : { ...EMPTY_LOOP },
  );
  const [bag, setBag] = useState<LoopBag | null>(null);
  const [appliedHash, setAppliedHash] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [exactIn, setExactIn] = useState<bigint | null>(null);
  const bagRef = useRef<LoopBag | null>(null);
  const savedRef = useRef<LoopSaved>(EMPTY_LOOP);
  const armed = useRef<LoopStep | null>(null);
  const owner = address ?? "";
  const [hydrated, setHydrated] = useState(false);

  const bagTick = flow.phase === "done" ? (flow.txHashes[0] ?? "done") : flow.phase;
  const pendingHash = flow.phase === "done" ? (flow.txHashes[0] ?? null) : null;
  const settling = pendingHash != null && pendingHash !== appliedHash;
  bagRef.current = bag;
  savedRef.current = saved;

  useEffect(() => {
    if (!owner) return;
    const loaded = loadSaved(owner);
    savedRef.current = loaded;
    setSaved(loaded);
    setHydrated(true);
  }, [owner]);

  useEffect(() => {
    if (!owner || !hydrated) return;
    if (flow.phase !== "idle" && flow.phase !== "done") return;
    let cancel = false;
    const hash = pendingHash;
    void (async () => {
      let next = savedRef.current;
      if (!next.lpStart && !hash) {
        const first = await readLoop(rpcUrl, owner as Address, sand, next);
        if (cancel) return;
        if (!first.ok) {
          setLocalError(first.error);
          return;
        }
        if (first.bag.lp <= 0n) return;
        next = { ...next, lpStart: first.bag.lp.toString() };
        setSaved(next);
        saveSaved(owner, next);
        setBag(first.bag);
        return;
      }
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
        const revokeMove =
          move === "revoke-sand" ||
          move === "revoke-tax" ||
          move === "revoke-wpls" ||
          move === "revoke-lp";
        if (move === "deploy-tax" && receipt.contractAddress) {
          next = { ...next, tax: receipt.contractAddress };
        }
        if (move === "deploy-badge" && receipt.contractAddress) {
          next = { ...next, badge: receipt.contractAddress };
        }
        if (move === "transfer-badge") next = { ...next, sent: true };
        const before = bagRef.current;
        let caught = move === "transfer-badge";
        let latest: LoopBag | null = null;
        if (revokeMove) {
          for (let i = 0; i < 12; i += 1) {
            const read = await readLoop(rpcUrl, owner as Address, sand, next);
            if (cancel) return;
            if (!read.ok) {
              setLocalError(read.error);
              setAppliedHash(hash);
              return;
            }
            latest = read.bag;
            const allowanceClear =
              move === "revoke-sand"
                ? read.bag.sandAllowance === 0n
                : move === "revoke-tax"
                  ? read.bag.taxAllowance === 0n
                  : move === "revoke-wpls"
                    ? read.bag.wplsAllowance === 0n
                    : read.bag.lpAllowance === 0n;
            if (allowanceClear) {
              caught = true;
              break;
            }
            if (i < 11) await new Promise((r) => setTimeout(r, 1000));
          }
          if (!caught && latest) {
            caught = true;
          }
        } else {
          for (let i = 0; i < 8 && !caught; i += 1) {
            const read = await readLoop(rpcUrl, owner as Address, sand, next);
            if (cancel) return;
            if (!read.ok) {
              setLocalError(read.error);
              setAppliedHash(hash);
              return;
            }
            latest = read.bag;
            const half = pullAmount(read.bag, next);
            caught =
              move === "approve-lp"
                ? read.bag.lpAllowance >= half
                : move === "remove"
                  ? before != null && read.bag.lp < before.lp
                  : move === "deploy-tax"
                    ? read.bag.taxCode
                    : move === "wrap"
                      ? read.bag.wpls >= WPLS_LIQ
                      : move === "approve-tax"
                        ? read.bag.taxAllowance >= TAX_LIQ
                        : move === "approve-wpls"
                          ? read.bag.wplsAllowance >= WPLS_LIQ
                          : move === "add-tax"
                            ? read.bag.taxInPair > 0n
                            : move === "buy-tax"
                              ? before != null && read.bag.taxBal > before.taxBal
                              : move === "approve-tax-sell"
                                ? read.bag.taxAllowance >= TAX_SELL
                                : move === "sell-tax"
                                  ? before != null && read.bag.taxBal < before.taxBal
                                  : move === "exact-sand"
                                    ? before != null && read.bag.sandBal > before.sandBal
                                    : move === "deploy-badge"
                                      ? read.bag.badgeCode
                                      : move === "mint"
                                        ? read.bag.minted > 0n
                                        : move === "burn"
                                          ? read.bag.badgeBal === 0n && read.bag.minted > 0n
                                          : false;
            if (!caught) await new Promise((r) => setTimeout(r, 1000));
          }
        }
        if (move === "buy-tax" && caught) next = { ...next, bought: true };
        if (move === "sell-tax" && caught) next = { ...next, sold: true };
        if (move === "exact-sand" && caught) next = { ...next, exact: true };
        if (latest && loopRevokesClear(latest)) {
          next = { ...next, complete: true };
        }
        setSaved(next);
        saveSaved(owner, next);
        if (latest) setBag(latest);
        setLocalError(caught ? null : "Balance has not caught up yet");
        setAppliedHash(hash);
        return;
      }
      const read = await readLoop(rpcUrl, owner as Address, sand, next);
      if (cancel) return;
      if (!read.ok) {
        setLocalError(read.error);
        return;
      }
      setBag(read.bag);
      setLocalError((prev) => (prev?.startsWith("Chain read failed") ? null : prev));
    })();
    return () => {
      cancel = true;
    };
  }, [appliedHash, bagTick, hydrated, owner, pendingHash, rpcUrl, sand, flow.phase]);

  const step: LoopStep = settling || !bag ? "wait" : nextLoopStep(bag, saved);

  useEffect(() => {
    if (!owner || !bag || saved.complete) return;
    if (
      saved.sent &&
      saved.badge &&
      saved.tax &&
      loopRevokesClear(bag)
    ) {
      const next = { ...saved, complete: true };
      savedRef.current = next;
      setSaved(next);
      saveSaved(owner, next);
    }
  }, [bag, owner, saved]);

  useEffect(() => {
    if (step !== "exact-sand") return;
    let cancel = false;
    void exactValue(rpcUrl, sand).then((q) => {
      if (!cancel && q.ok) setExactIn(q.value);
    });
    return () => {
      cancel = true;
    };
  }, [rpcUrl, sand, step]);

  const onArm = useCallback(async () => {
    setLocalError(null);
    if (!address || !bag || step === "wait" || step === "shipped") return;
    const price = await readFairGasPrice(rpcUrl);
    const need = loopValue(step, exactIn) + price * 400_000n;
    if (bag.pls < need) {
      setLocalError("Not enough test PLS for this step");
      return;
    }
    armed.current = step;
    if (step === "approve-lp" && bag.pair) {
      flow.arm(planApproveLp(bag.pair, pullAmount(bag, saved)));
      return;
    }
    if (step === "remove" && bag.pair) {
      const liquidity = pullAmount(bag, saved);
      const mins = removalMins(bag, liquidity);
      flow.arm(planRemove(sand, liquidity, mins.sandMin, mins.plsMin, address as Address));
      return;
    }
    if (step === "deploy-tax") {
      flow.arm(planDeployTax());
      return;
    }
    if (step === "wrap") {
      flow.arm(planWrap());
      return;
    }
    if (step === "approve-tax" && saved.tax) {
      flow.arm(planApproveTaxFor(saved.tax as Address));
      return;
    }
    if (step === "approve-wpls") {
      flow.arm(planApproveWpls());
      return;
    }
    if (step === "add-tax" && saved.tax) {
      flow.arm(planAddTax(saved.tax as Address, address as Address));
      return;
    }
    if ((step === "buy-tax" || step === "sell-tax") && saved.tax) {
      const tax = saved.tax as Address;
      const buying = step === "buy-tax";
      const quoted = await supportingMin(
        rpcUrl,
        buying ? TAX_BUY : TAX_SELL,
        buying ? [TEST_WPLS, tax] : [tax, TEST_WPLS],
      );
      if (!quoted.ok) {
        setLocalError(quoted.error);
        return;
      }
      flow.arm(
        buying
          ? planBuyTax(tax, address as Address, quoted.minOut)
          : planSellTax(tax, address as Address, quoted.minOut),
      );
      return;
    }
    if (step === "approve-tax-sell" && saved.tax) {
      flow.arm(planApproveTaxSell(saved.tax as Address));
      return;
    }
    if (step === "exact-sand") {
      const quoted = exactIn != null ? { ok: true as const, value: exactIn } : await exactValue(rpcUrl, sand);
      if (!quoted.ok) {
        setLocalError(quoted.error);
        return;
      }
      flow.arm(planExact(sand, address as Address, quoted.value));
      return;
    }
    if (step === "deploy-badge") {
      flow.arm(planDeployBadge());
      return;
    }
    if (step === "mint" && saved.badge) {
      flow.arm(planMint(saved.badge as Address));
      return;
    }
    if (step === "transfer-badge" && saved.badge) {
      flow.arm(planTransferBadge(saved.badge as Address, address as Address));
      return;
    }
    if (step === "burn" && saved.badge) {
      flow.arm(planBurn(saved.badge as Address));
      return;
    }
    if (step === "revoke-sand") {
      flow.arm(planRevoke(sand, "Set the SAND approval back to zero"));
      return;
    }
    if (step === "revoke-tax") {
      if (!saved.tax) {
        setLocalError("Tax coin address missing from desk memory — refresh the page");
        return;
      }
      flow.arm(planRevoke(saved.tax as Address, "Set the tax-coin approval back to zero"));
      return;
    }
    if (step === "revoke-wpls") {
      flow.arm(planRevoke(TEST_WPLS, "Set the WPLS approval back to zero"));
      return;
    }
    if (step === "revoke-lp") {
      if (!bag.pair) {
        setLocalError("Pool receipt address missing — refresh balances");
        return;
      }
      flow.arm(planRevoke(bag.pair, "Set the pool-receipt approval back to zero"));
    }
  }, [address, bag, exactIn, flow, rpcUrl, sand, saved, step]);

  return (
    <div className="nodrag">
      <div className="hint">
        {step === "shipped"
          ? "Loop finished. Both pools stay open, the badge is burned, and approvals are zero."
          : "Pull half the pool, trade a taxed coin, buy exact SAND, mint a badge, revoke."}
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
      ) : (
        <button
          type="button"
          className="primary"
          disabled={step === "wait" || step === "shipped" || !address}
          onClick={() => void onArm()}
        >
          {loopLabel(step)}
        </button>
      )}
      {localError || flow.error ? (
        <div className="hint warn">{localError || flow.error}</div>
      ) : null}
      {flow.phase === "done" && flow.txHashes[0] ? (
        <div className="hint">Landed {flow.txHashes[0].slice(0, 10)}…</div>
      ) : null}
    </div>
  );
}
