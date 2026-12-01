import { formatEther, type Hex } from "viem";
import { clearSignFooter, clearSignLeadIn } from "../wallet/confirmCopy";
import { useDesk } from "../desk/DeskContext";
import { deskChainProfile } from "../modules/desk-chains";
import { splitAddrForVerify } from "../lib/addressDefense";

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
  const { chainId } = useDesk();
  const chain = deskChainProfile(chainId);
  if (!lines.length) return null;
  const foot =
    footer ??
    (addressSource !== undefined
      ? clearSignLabOrDeviceFooter(addressSource)
      : undefined);
  return (
    <div className="clear-sign-preview nodrag">
      <div className="clear-sign-title">Review before send</div>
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
        const creating = !line.to || !line.to.startsWith("0x");
        /** Native coin send — `to` is the recipient EOA, not a contract */
        const nativeSend =
          !creating &&
          line.valueWei > 0n &&
          (line.data === "0x" || line.data === "0x0" || bytes <= 0);
        const recipient = line.payTo || (nativeSend ? line.to : undefined);
        const toExplorer =
          !creating && chain.explorer && line.to.startsWith("0x")
            ? `${chain.explorer.replace(/\/$/, "")}/address/${line.to}`
            : null;
        const recipParts = recipient ? splitAddrForVerify(recipient) : null;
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
                    Contract{" "}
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
            {!nativeSend && line.payTo ? (
              <div className="hint clear-sign-payto" title={line.payTo}>
                Pay to{" "}
                {recipParts ? (
                  <code className="addr-verify">
                    <span className="addr-edge">{recipParts.head}</span>
                    <span className="addr-mid">{recipParts.mid}</span>
                    <span className="addr-edge">{recipParts.tail}</span>
                  </code>
                ) : (
                  line.payTo
                )}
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
              </div>
            ) : null}
          </div>
        );
      })}
      {foot ? <div className="hint law">{foot}</div> : null}
    </div>
  );
}
