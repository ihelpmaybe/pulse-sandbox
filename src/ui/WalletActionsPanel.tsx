/**
 * Wallet send / approve / revoke / wrap — Clear-Sign Action Kit faces.
 */
import { useCallback, useMemo, useState } from "react";
import type { Address } from "viem";
import {
  parseDeskAddress,
  prepareApproveErc20,
  prepareSendErc20,
  prepareSendPls,
} from "../chain/actions/walletBasics";
import { prepareUnwrapWpls, prepareWrapPls } from "../chain/actions/wpls";
import { PULSE_COINS } from "../modules/coins";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { confirmBroadcastLabel } from "../wallet/confirmCopy";
import { addressDefenseHints, splitAddrForVerify } from "../lib/addressDefense";
import { ClearSignTxSummary, reviewedWalletRecipient } from "./ClearSignTxSummary";
import { LookalikeAckGate } from "./LookalikeAckGate";
import { TxRiskStrip } from "./TxRiskStrip";

const SEND_TOKENS = PULSE_COINS.filter(
  (c) => c.id === "pls" || c.tags?.includes("core"),
).slice(0, 8);

type Mode = "send" | "approve" | "wrap";

export function WalletActionsPanel({ onDone }: { onDone?: () => void }) {
  const { isPulseHome, isEthHome } = useDesk();
  const flow = useClearSignFlow();
  const [mode, setMode] = useState<Mode>("send");
  const [tokenId, setTokenId] = useState("pls");
  const [toRaw, setToRaw] = useState("");
  const [amount, setAmount] = useState("");
  const [spenderRaw, setSpenderRaw] = useState("");
  const [wrapDir, setWrapDir] = useState<"wrap" | "unwrap">("wrap");

  const toLiveHints = useMemo(
    () =>
      mode === "send" && toRaw.trim()
        ? addressDefenseHints({
            recipient: toRaw,
            fromAddress: flow.address,
          })
        : [],
    [flow.address, mode, toRaw],
  );
  const toVerify = useMemo(
    () => (mode === "send" ? splitAddrForVerify(toRaw) : null),
    [mode, toRaw],
  );
  const spenderLiveHints = useMemo(
    () =>
      mode === "approve" && spenderRaw.trim()
        ? addressDefenseHints({
            recipient: spenderRaw,
            fromAddress: flow.address,
          })
        : [],
    [flow.address, mode, spenderRaw],
  );
  const spenderVerify = useMemo(
    () => (mode === "approve" ? splitAddrForVerify(spenderRaw) : null),
    [mode, spenderRaw],
  );

  const token = useMemo(
    () => SEND_TOKENS.find((c) => c.id === tokenId) ?? SEND_TOKENS[0],
    [tokenId],
  );

  const onArmSend = useCallback(() => {
    const to = parseDeskAddress(toRaw);
    if (!to) {
      flow.setError("bad recipient address");
      return;
    }
    if (!token) {
      flow.setError("pick a token");
      return;
    }
    const plan =
      token.id === "pls"
        ? prepareSendPls({ to, amountPls: amount })
        : prepareSendErc20({
            token: token.address as Address,
            tokenSymbol: token.symbol,
            decimals: token.decimals,
            to,
            amount,
          });
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [amount, flow, toRaw, token]);

  const onArmApprove = useCallback(
    (revoke: boolean) => {
      const spender = parseDeskAddress(spenderRaw);
      if (!spender) {
        flow.setError("bad spender address");
        return;
      }
      if (!token?.address || token.id === "pls") {
        flow.setError("pick an ERC-20 (not PLS)");
        return;
      }
      const plan = prepareApproveErc20({
        token: token.address as Address,
        tokenSymbol: token.symbol,
        decimals: token.decimals,
        spender,
        amount: revoke ? "0" : amount,
        revoke,
      });
      if ("error" in plan) {
        flow.setError(plan.error);
        return;
      }
      flow.arm(plan);
    },
    [amount, flow, spenderRaw, token],
  );

  const onArmWrap = useCallback(() => {
    const plan =
      wrapDir === "wrap"
        ? prepareWrapPls(amount)
        : prepareUnwrapWpls(amount);
    if ("error" in plan) {
      flow.setError(plan.error);
      return;
    }
    flow.arm(plan);
  }, [amount, flow, wrapDir]);

  const onConfirm = useCallback(async (event: MouseEvent) => {
    const ok = await flow.confirm(event);
    if (ok && onDone) onDone();
  }, [flow, onDone]);

  return (
    <div className="wallet-actions nodrag">
      <div className="title-row" style={{ gap: 6 }}>
        <button
          type="button"
          className={mode === "send" ? "active" : ""}
          onClick={() => setMode("send")}
        >
          Send
        </button>
        <button
          type="button"
          className={mode === "approve" ? "active" : ""}
          onClick={() => setMode("approve")}
        >
          Approve
        </button>
        {isPulseHome ? (
          <button
            type="button"
            className={mode === "wrap" ? "active" : ""}
            onClick={() => setMode("wrap")}
          >
            Wrap
          </button>
        ) : null}
      </div>
      {isEthHome && !isPulseHome ? (
        <div className="hint law">
          Ethereum home · WPLS wrap/unwrap lives on Pulse — arm Network → Pulse
          (369) for the Wrap tab
        </div>
      ) : null}
      {mode !== "wrap" ? (
        <label className="hint">
          Token
          <select
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
          >
            {SEND_TOKENS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.symbol}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {mode === "send" ? (
        <div className="wallet-actions-send-face">
          <p className="hint law wallet-actions-send-law">
            {isEthHome ? "Ethereum home" : isPulseHome ? "Pulse home" : "Off-home"}
            {" · "}
            poison checks on · verify the middle of To before you sign
          </p>
          <div className="wallet-actions-send-grid">
            <div className="wallet-actions-send-fields">
              <label className="hint">
                To
                <input
                  value={toRaw}
                  onChange={(e) => setToRaw(e.target.value)}
                  placeholder="0x… (paste full — check the middle)"
                  spellCheck={false}
                  autoComplete="off"
                />
              </label>
              <label className="hint">
                Amount
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.0"
                />
              </label>
            </div>
            <aside className="wallet-actions-send-verify" aria-label="Address verify">
              {toVerify ? (
                <div className="hint addr-live" title={toVerify.checksum}>
                  Verify middle{" "}
                  <code className="addr-verify">
                    <span className="addr-edge">{toVerify.head}</span>
                    <span className="addr-mid">{toVerify.mid}</span>
                    <span className="addr-edge">{toVerify.tail}</span>
                  </code>
                </div>
              ) : (
                <p className="hint">Paste a full To address to highlight the middle.</p>
              )}
              {toLiveHints.map((h, i) => (
                <div
                  key={`to-def-${i}`}
                  className={`hint${h.tone === "warn" ? " warn" : ""}`}
                >
                  {h.text}
                </div>
              ))}
            </aside>
          </div>
          <button type="button" onClick={onArmSend}>
            Preview send
          </button>
        </div>
      ) : null}

      {mode === "approve" ? (
        <>
          <div className="hint law">
            Poison checks on · verify the middle of Spender (router / farm)
          </div>
          <label className="hint">
            Spender
            <input
              value={spenderRaw}
              onChange={(e) => setSpenderRaw(e.target.value)}
              placeholder="router / farm 0x… (check the middle)"
              spellCheck={false}
              autoComplete="off"
            />
          </label>
          {spenderVerify ? (
            <div className="hint addr-live" title={spenderVerify.checksum}>
              Verify middle{" "}
              <code className="addr-verify">
                <span className="addr-edge">{spenderVerify.head}</span>
                <span className="addr-mid">{spenderVerify.mid}</span>
                <span className="addr-edge">{spenderVerify.tail}</span>
              </code>
            </div>
          ) : null}
          {spenderLiveHints.map((h, i) => (
            <div
              key={`sp-def-${i}`}
              className={`hint${h.tone === "warn" ? " warn" : ""}`}
            >
              {h.text}
            </div>
          ))}
          <label className="hint">
            Amount
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
            />
          </label>
          <div className="title-row" style={{ gap: 6 }}>
            <button type="button" onClick={() => onArmApprove(false)}>
              Preview approve
            </button>
            <button type="button" onClick={() => onArmApprove(true)}>
              Preview revoke
            </button>
          </div>
        </>
      ) : null}

      {mode === "wrap" ? (
        <>
          <label className="hint">
            Direction
            <select
              value={wrapDir}
              onChange={(e) =>
                setWrapDir(e.target.value as "wrap" | "unwrap")
              }
            >
              <option value="wrap">PLS → WPLS</option>
              <option value="unwrap">WPLS → PLS</option>
            </select>
          </label>
          <label className="hint">
            Amount
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
            />
          </label>
          <button type="button" onClick={onArmWrap}>
            Preview {wrapDir}
          </button>
        </>
      ) : null}

      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip
            tokenAddress={
              mode === "wrap" || token?.id === "pls"
                ? null
                : (token?.address ?? null)
            }
            recipient={
              mode === "send"
                ? toRaw || null
                : mode === "approve"
                  ? spenderRaw || null
                  : null
            }
            amountHuman={amount || null}
            fromAddress={flow.address}
          />
          <LookalikeAckGate
            recipient={reviewedWalletRecipient(flow.preview[0])}
            fromAddress={flow.address}
          >
            {({ blocked }) => (
              <div className="title-row" style={{ gap: 6 }}>
                <button
                  type="button"
                  disabled={
                    blocked ||
                    !flow.canBroadcast ||
                    flow.phase === "signing"
                  }
                  title={
                    blocked
                      ? "Check the middle digits first (lookalike warn)"
                      : undefined
                  }
                  onClick={(event) => void onConfirm(event.nativeEvent)}
                >
                  {confirmBroadcastLabel(
                    flow.addressSource,
                    flow.phase === "signing",
                  )}
                </button>
                <button type="button" onClick={flow.cancel}>
                  Cancel
                </button>
              </div>
            )}
          </LookalikeAckGate>
        </>
      ) : null}

      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
    </div>
  );
}
