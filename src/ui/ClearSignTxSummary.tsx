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
        const toExplorer =
          !creating && chain.explorer && line.to.startsWith("0x")
            ? `${chain.explorer.replace(/\/$/, "")}/address/${line.to}`
            : null;
        return (
          <div key={`${line.label}-${i}`} className="clear-sign-line">
            <div className="clear-sign-label">{line.label}</div>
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
            {line.payTo ? (
              <div className="hint clear-sign-payto" title={line.payTo}>
                Pay to{" "}
                {(() => {
                  const parts = splitAddrForVerify(line.payTo);
                  if (!parts) return line.payTo;
                  return (
                    <code className="addr-verify">
                      <span className="addr-edge">{parts.head}</span>
                      <span className="addr-mid">{parts.mid}</span>
                      <span className="addr-edge">{parts.tail}</span>
                    </code>
                  );
                })()}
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
              Send amount{" "}
              {line.valueWei > 0n
                ? `${formatEther(line.valueWei)} ${chain.currency}`
                : `0 ${chain.currency}`}
            </div>
            <div className="hint">
              Data {bytes} bytes · id {selector}
            </div>
          </div>
        );
      })}
      {foot ? <div className="hint law">{foot}</div> : null}
    </div>
  );
}
