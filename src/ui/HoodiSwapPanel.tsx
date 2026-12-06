/**
 * Hoodi swap face — wrap ETH to WETH, then deposit WETH for vault shares.
 * One next step at a time so each signature can land before the next.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { formatEther, parseEther, type Address } from "viem";
import {
  HOODI_CHAIN_ID,
  HOODI_GAS_FALLBACK_WEI,
  HOODI_VAULT,
  HOODI_WETH,
  hoodiStepFee,
  prepareHoodiVaultApprove,
  prepareHoodiVaultDeposit,
  prepareHoodiWrap,
  quoteHoodiVaultShares,
  readHoodiAfterTx,
  readHoodiGasPrice,
  readHoodiPosition,
  type HoodiBag,
  type HoodiMove,
} from "../chain/hoodiSwap";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { deskChainProfile } from "../modules/desk-chains";
import { confirmBroadcastLabel } from "../wallet/confirmCopy";
import { ClearSignTxSummary } from "./ClearSignTxSummary";

function trimAmount(wei: bigint): string {
  const [whole, frac = ""] = formatEther(wei).split(".");
  const cut = frac.slice(0, 6).replace(/0+$/, "");
  return cut ? `${whole}.${cut}` : whole;
}

export function HoodiSwapPanel() {
  const { chainId, rpcUrl, address, addressSource } = useDesk();
  const flow = useClearSignFlow();
  const [amount, setAmount] = useState("0.01");
  const [quote, setQuote] = useState<string>("");
  const [ethWei, setEthWei] = useState<bigint | null>(null);
  const [wethWei, setWethWei] = useState<bigint | null>(null);
  const [allowance, setAllowance] = useState<bigint | null>(null);
  const [gasPriceWei, setGasPriceWei] = useState<bigint | null>(null);
  const [appliedHash, setAppliedHash] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const bagRef = useRef<HoodiBag | null>(null);
  const armedStep = useRef<HoodiMove | null>(null);
  const armedAmount = useRef<bigint | null>(null);

  const onHoodi = chainId === HOODI_CHAIN_ID;
  const chain = deskChainProfile(chainId);

  let amountWei: bigint | null = null;
  try {
    const parsed = parseEther(amount.trim());
    amountWei = parsed > 0n ? parsed : null;
  } catch {
    amountWei = null;
  }

  const bagTick =
    flow.phase === "done" ? (flow.txHashes[0] ?? "done") : flow.phase;
  const pendingHash = flow.phase === "done" ? (flow.txHashes[0] ?? null) : null;
  const settling = pendingHash != null && pendingHash !== appliedHash;

  if (ethWei != null && wethWei != null && allowance != null) {
    bagRef.current = { eth: ethWei, weth: wethWei, allowance };
  }

  useEffect(() => {
    if (!onHoodi) return;
    let cancel = false;
    void readHoodiGasPrice(rpcUrl).then((price) => {
      if (!cancel) setGasPriceWei(price);
    });
    return () => {
      cancel = true;
    };
  }, [onHoodi, rpcUrl, bagTick]);

  useEffect(() => {
    if (!onHoodi || !address) {
      setEthWei(null);
      setWethWei(null);
      setAllowance(null);
      return;
    }
    if (flow.phase !== "idle" && flow.phase !== "done") return;
    let cancel = false;
    const hash = pendingHash;
    void (async () => {
      if (hash && hash !== appliedHash) {
        const move = armedStep.current;
        const amount = armedAmount.current;
        const settled =
          move && amount != null
            ? await readHoodiAfterTx(
                rpcUrl,
                address as Address,
                hash,
                bagRef.current,
                move,
                amount,
              )
            : await readHoodiPosition(rpcUrl, address as Address).then((bag) =>
                bag.ok
                  ? {
                      ok: true as const,
                      bag: {
                        eth: bag.eth,
                        weth: bag.weth,
                        allowance: bag.allowance,
                      },
                      reverted: false,
                      caughtUp: true,
                    }
                  : bag,
              );
        if (cancel) return;
        if (!settled.ok) {
          setLocalError(settled.error);
          setAppliedHash(hash);
          return;
        }
        setEthWei(settled.bag.eth);
        setWethWei(settled.bag.weth);
        setAllowance(settled.bag.allowance);
        setAppliedHash(hash);
        if (settled.reverted) setLocalError("That transaction reverted");
        else if (!settled.caughtUp) setLocalError("Balance has not caught up yet");
        else setLocalError(null);
        return;
      }
      const bag = await readHoodiPosition(rpcUrl, address as Address);
      if (cancel || !bag.ok) return;
      setEthWei(bag.eth);
      setWethWei(bag.weth);
      setAllowance(bag.allowance);
    })();
    return () => {
      cancel = true;
    };
  }, [address, appliedHash, bagTick, onHoodi, pendingHash, rpcUrl, flow.phase]);

  useEffect(() => {
    if (!onHoodi || amountWei == null) {
      setQuote("");
      return;
    }
    const assets = amountWei;
    let cancel = false;
    setQuote("quoting shares…");
    void quoteHoodiVaultShares(rpcUrl, assets).then((r) => {
      if (cancel) return;
      setQuote(
        r.ok
          ? `${trimAmount(assets)} Hoodi ETH → about ${trimAmount(r.shares)} test vault shares`
          : "Share quote unavailable",
      );
    });
    return () => {
      cancel = true;
    };
  }, [amountWei, onHoodi, rpcUrl]);

  const enoughWeth =
    amountWei != null && wethWei != null && wethWei >= amountWei;
  const enoughAllowance =
    amountWei != null && allowance != null && allowance >= amountWei;

  const step: "wrap" | "approve" | "deposit" | "wait" = settling
    ? "wait"
    : !enoughWeth
      ? ethWei == null && address
        ? "wait"
        : "wrap"
      : !enoughAllowance
        ? allowance == null
          ? "wait"
          : "approve"
        : "deposit";

  const price = gasPriceWei ?? HOODI_GAS_FALLBACK_WEI;
  const feeNeed = step === "wait" ? 0n : hoodiStepFee(price, step);
  const gasShort =
    ethWei != null &&
    step !== "wait" &&
    (step === "wrap"
      ? amountWei != null && ethWei < amountWei + feeNeed
      : ethWei < feeNeed);

  const onArm = useCallback(() => {
    setLocalError(null);
    if (!address) {
      setLocalError("Connect a wallet to review this Hoodi transaction.");
      return;
    }
    if (addressSource === "lab") {
      setLocalError(
        "Lab Anvil is for local Pulse practice. Connect a wallet on Hoodi to continue.",
      );
      return;
    }
    if (amountWei == null) {
      setLocalError("Enter an ETH amount");
      return;
    }
    armedStep.current = step === "wait" ? null : step;
    armedAmount.current = amountWei;
    const plan =
      step === "wrap"
        ? prepareHoodiWrap(amount)
        : step === "approve"
          ? prepareHoodiVaultApprove(amount)
          : step === "deposit"
            ? prepareHoodiVaultDeposit(amount, address as Address)
            : { error: "Still reading the wallet" };
    if ("error" in plan) {
      setLocalError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [address, addressSource, amount, amountWei, flow, step]);

  const onConfirm = useCallback(async (event: MouseEvent) => {
    await flow.confirm(event);
  }, [flow]);

  if (!onHoodi) {
    return (
      <div className="hint">
        Switch the Network card to Hoodi. This swap only runs there. Desk is on{" "}
        {chain.label}.
      </div>
    );
  }

  const wrapBlocked = gasShort && address != null;
  const armLabel =
    step === "approve"
      ? "Approve the vault"
      : step === "deposit"
        ? "Deposit for shares"
        : "Wrap to WETH";

  return (
    <div className="nodrag">
      <div className="meta">Practice money · Wrap Hoodi ETH, then deposit for test vault shares.</div>
      <div className="hint">{quote || "Enter an amount"}</div>
      <label className="treasure-field">
        <span>Hoodi testnet ETH</span>
        <input
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setLocalError(null);
            if (flow.phase === "preview") flow.cancel();
          }}
        />
      </label>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            manifest={{ chainId: HOODI_CHAIN_ID, addresses: [HOODI_WETH, HOODI_VAULT] }}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              className="primary"
              disabled={!flow.canBroadcast || flow.phase === "signing"}
              onClick={(event) => void onConfirm(event.nativeEvent)}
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
          disabled={step === "wait" || wrapBlocked}
          title={
            wrapBlocked
              ? "Not enough ETH for this amount plus the gas still ahead"
              : undefined
          }
          onClick={onArm}
        >
          {step === "wait" ? "Reading wallet…" : armLabel}
        </button>
      )}
      {wrapBlocked && !flow.preview ? (
        <div className="hint warn">
          {step === "wrap"
            ? "Not enough ETH for that amount plus gas for the wrap, approve, and deposit."
            : "Not enough ETH left for gas."}
        </div>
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
          WETH {HOODI_WETH}
          <br />
          Vault {HOODI_VAULT}
          <br />
          Shares stay on this address.
          {wethWei != null ? ` WETH now ${trimAmount(wethWei)}.` : ""}
        </div>
      </details>
    </div>
  );
}
