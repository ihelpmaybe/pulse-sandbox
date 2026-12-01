import {
  decodeFunctionData,
  erc20Abi,
  formatEther,
  type Hex,
} from "viem";
import { clearSignFooter, clearSignLeadIn } from "../wallet/confirmCopy";
import { useDesk } from "../desk/DeskContext";
import { deskChainProfile } from "../modules/desk-chains";
import { splitAddrForVerify } from "../lib/addressDefense";
import {
  deskBroadcastHint,
  type DeskAddressSource,
} from "../lab/signDeskTx";

export type ClearSignTxLine = {
  label: string;
  to: string;
  valueWei: bigint;
  data: Hex;
  /** Human pay-to (EOA) when `to` is a token/router contract — show full, verify middle. */
  payTo?: string;
};

function shortAddr(a: string): string {
  if (a.length < 12) return a;
  return `${a.slice(0, 8)}…${a.slice(-4)}`;
}

function calldataHints(data: Hex): { bytes: number; selector: string } {
  const hex = data.startsWith("0x") ? data.slice(2) : data;
  const bytes = Math.floor(hex.length / 2);
  const selector = data.length >= 10 ? data.slice(0, 10) : data;
  return { bytes, selector };
}

const APPROVE_SEL = "0x095ea7b3";

type ApproveDecode = {
  spender: string;
  amountRaw: bigint;
  unlimited: boolean;
};

function decodeApproveCalldata(data: Hex): ApproveDecode | null {
  const { selector } = calldataHints(data);
  if (selector.toLowerCase() !== APPROVE_SEL) return null;
  try {
    const decoded = decodeFunctionData({ abi: erc20Abi, data });
    if (decoded.functionName !== "approve") return null;
    const [spender, amount] = decoded.args as readonly [`0x${string}`, bigint];
    const unlimited = amount >= 2n ** 255n;
    return { spender, amountRaw: amount, unlimited };
  } catch {
    return null;
  }
}

/** Standing Lab / inject / device footer — PulseX / Piteas / LP clear-sign. */
export function clearSignLabOrDeviceFooter(
  addressSource: string | null | undefined,
): string {
  return clearSignFooter(addressSource);
}

export function ClearSignTxSummary({
  lines,
  addressSource,
  footer,
}: {
  lines: ClearSignTxLine[];
  /** Prefer this — always stamps Lab vs device when set. */
  addressSource?: string | null;
  /** Override only when needed; defaults from addressSource. */
  footer?: string;
}) {
  const { chainId, rpcUrl, address } = useDesk();
  const chain = deskChainProfile(chainId);
  if (!lines.length) return null;
  const foot =
    footer ??
    (addressSource !== undefined
      ? deskBroadcastHint({
          addressSource: (addressSource ?? null) as DeskAddressSource,
          rpcUrl,
          from: address,
        })
      : undefined);
  return (
    <div className="clear-sign-preview nodrag">
      <div className="clear-sign-title">Review before send</div>
      {lines.length > 1 ? (
        <div className="hint law" title="Multi-step clear-sign · confirm runs in order">
          {lines.length} steps · {lines.map((l, i) => `${i + 1}. ${l.label}`).join(" → ")}
        </div>
      ) : null}
      <div className="hint">{clearSignLeadIn()}</div>
      <div
        className="hint law"
        title={`chainId ${chainId}`}
      >
        Network · {chain.label} ({chainId})
        {chain.explorer ? (
          <>
            {" · "}
            <a
              className="nodrag"
              href={chain.explorer}
              target="_blank"
              rel="noreferrer"
            >
              explorer
            </a>
          </>
        ) : null}
      </div>
      {lines.map((line, i) => {
        const { bytes, selector } = calldataHints(line.data);
        const approve = decodeApproveCalldata(line.data);
        const creating = !line.to || !line.to.startsWith("0x");
        /** Native coin send — `to` is the recipient EOA, not a contract */
        const nativeSend =
          !creating &&
          line.valueWei > 0n &&
          (line.data === "0x" || line.data === "0x0" || bytes <= 0);
        const recipient =
          line.payTo ||
          approve?.spender ||
          (nativeSend ? line.to : undefined);
        const isApprove = Boolean(approve);
        const toExplorer =
          !creating && chain.explorer && line.to.startsWith("0x")
            ? `${chain.explorer.replace(/\/$/, "")}/address/${line.to}`
            : null;
        const recipParts = recipient ? splitAddrForVerify(recipient) : null;
        const contractKind = isApprove ? "Token" : "Contract";
        const humanKind = isApprove ? "Spender" : "Pay to";
        return (
          <div key={`${line.label}-${i}`} className="clear-sign-line">
            <div className="clear-sign-label">{line.label}</div>
            {nativeSend ? (
              <div className="hint clear-sign-payto" title={line.to}>
                To{" "}
                {recipParts ? (
                  <code className="addr-verify">
                    <span className="addr-edge">{recipParts.head}</span>
                    <span className="addr-mid">{recipParts.mid}</span>
                    <span className="addr-edge">{recipParts.tail}</span>
                  </code>
                ) : (
                  line.to
                )}
              </div>
            ) : (
              <div className="hint">
                {creating ? (
                  "Create a new contract"
                ) : (
                  <>
                    {contractKind}{" "}
                    {toExplorer ? (
                      <a
                        className="nodrag"
                        href={toExplorer}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {shortAddr(line.to)}
                      </a>
                    ) : (
                      shortAddr(line.to)
                    )}
                  </>
                )}
              </div>
            )}
            {!nativeSend && recipient ? (
              <div className="hint clear-sign-payto" title={recipient}>
                {humanKind}{" "}
                {recipParts ? (
                  <code className="addr-verify">
                    <span className="addr-edge">{recipParts.head}</span>
                    <span className="addr-mid">{recipParts.mid}</span>
                    <span className="addr-edge">{recipParts.tail}</span>
                  </code>
                ) : (
                  recipient
                )}
              </div>
            ) : null}
            {approve ? (
              <div
                className="hint"
                title={
                  approve.unlimited || approve.amountRaw === 0n
                    ? undefined
                    : `${approve.amountRaw.toString()} raw`
                }
              >
                Allowance{" "}
                {approve.amountRaw === 0n
                  ? "0 (revoke)"
                  : approve.unlimited
                    ? "unlimited"
                    : `${approve.amountRaw.toString()} raw`}
              </div>
            ) : null}
            <div
              className="hint"
              title={
                line.valueWei > 0n
                  ? `${line.valueWei.toString()} wei`
                  : undefined
              }
            >
              {nativeSend ? (
                <>
                  Amount {formatEther(line.valueWei)} {chain.currency}
                </>
              ) : isApprove ? (
                <>
                  Native send {`0 ${chain.currency}`}
                </>
              ) : (
                <>
                  Send amount{" "}
                  {line.valueWei > 0n
                    ? `${formatEther(line.valueWei)} ${chain.currency}`
                    : `0 ${chain.currency}`}
                </>
              )}
            </div>
            {!nativeSend ? (
              <div className="hint">
                Data {bytes} bytes · id {selector}
                {isApprove ? " · approve" : ""}
              </div>
            ) : null}
          </div>
        );
      })}
      {foot ? <div className="hint law">{foot}</div> : null}
    </div>
  );
}
