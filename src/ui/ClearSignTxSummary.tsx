import {
  decodeFunctionData,
  erc20Abi,
  formatEther,
  getAddress,
  isAddress,
  type Hex,
} from "viem";
import { clearSignFooter, clearSignLeadIn } from "../wallet/confirmCopy";
import { useDesk } from "../desk/DeskContext";
import { deskChainProfile } from "../modules/desk-chains";
import { splitAddrForVerify } from "../lib/addressDefense";
import { reviewPulseXLiquidity } from "../chain/pulsexLp";
import { reviewRouterSwap } from "../chain/reviewRouterSwap";
import { MINTRA_PLS_CURRENCY, reviewMintraCall } from "../chain/mintra";
import {
  deskBroadcastHint,
  type DeskAddressSource,
} from "../lab/signDeskTx";
import { ClearSignBalanceDeltaStrip } from "./ClearSignBalanceDeltaStrip";

export type ClearSignTxLine = {
  chainId?: number;
  label: string;
  to: string;
  valueWei: bigint;
  data: Hex;
  /** Human pay-to (EOA) when `to` is a token/router contract — show full, verify middle. */
  payTo?: string;
};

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

function decodeTokenCalldata(data: Hex): ApproveDecode | { recipient: string; amountRaw: bigint } | null {
  const { selector } = calldataHints(data);
  if (![APPROVE_SEL, "0xa9059cbb"].includes(selector.toLowerCase())) return null;
  try {
    const decoded = decodeFunctionData({ abi: erc20Abi, data });
    if (decoded.functionName === "transfer") {
      const [recipient, amountRaw] = decoded.args;
      return { recipient, amountRaw };
    }
    if (decoded.functionName !== "approve") return null;
    const [spender, amount] = decoded.args as readonly [`0x${string}`, bigint];
    const unlimited = amount === (1n << 256n) - 1n;
    return { spender, amountRaw: amount, unlimited };
  } catch {
    return null;
  }
}

/** Address the armed wallet send or approval actually names. */
export function reviewedWalletRecipient(line: ClearSignTxLine | undefined) {
  if (!line) return null;
  if (line.data.toLowerCase() === "0x") return line.to;
  const token = decodeTokenCalldata(line.data);
  if (token) return "spender" in token ? token.spender : token.recipient;
  return line.payTo ?? null;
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
  manifest,
}: {
  lines: ClearSignTxLine[];
  manifest?: { chainId: number; addresses: readonly string[] };
  /** Prefer this — always stamps Lab vs device when set. */
  addressSource?: string | null;
  /** Override only when needed; defaults from addressSource. */
  footer?: string;
}) {
  const { chainId: deskChainId, rpcUrl, address } = useDesk();
  const chainId = lines[0]?.chainId ?? deskChainId;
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
        const lineChainId = line.chainId ?? chainId;
        const lineChain = deskChainProfile(lineChainId);
        const { bytes, selector } = calldataHints(line.data);
        const tokenCall = decodeTokenCalldata(line.data);
        const approve = tokenCall && "spender" in tokenCall ? tokenCall : null;
        const transfer = tokenCall && "recipient" in tokenCall ? tokenCall : null;
        const liquidity = reviewPulseXLiquidity(lineChainId, line.to, line.data, line.valueWei);
        const swap = reviewRouterSwap(lineChainId, line.to, line.data, line.valueWei);
        const mintra = reviewMintraCall(lineChainId, line.to, line.data);
        const listing = mintra?.functionName === "createListing" ? mintra.args[0] : null;
        const marketplace = listing ? splitAddrForVerify(line.to) : null;
        const trimmedTo = line.to.trim();
        const creating = !trimmedTo;
        const validTo = !creating && isAddress(trimmedTo, { strict: false });
        const checksumTo = validTo ? getAddress(trimmedTo.toLowerCase()) : trimmedTo;
        /** Empty calldata can send native currency to any recipient, including a contract. */
        const nativeSend =
          !creating &&
          line.data.toLowerCase() === "0x";
        const recipient =
          approve?.spender ?? transfer?.recipient ?? swap?.recipient ?? liquidity?.recipient ?? (nativeSend ? checksumTo : line.payTo);
        const isApprove = Boolean(approve);
        const toExplorer =
          validTo && lineChain.explorer
            ? `${lineChain.explorer.replace(/\/$/, "")}/address/${checksumTo}`
            : null;
        const recipParts = recipient ? splitAddrForVerify(recipient) : null;
        const contractKind = tokenCall ? "Token" : "Contract";
        const humanKind = isApprove ? "Spender" : "Pay to";
        const checkingApproval = selector.toLowerCase() === APPROVE_SEL;
        const target = checkingApproval ? approve?.spender : checksumTo;
        const manifestMatch = manifest && !!target &&
          manifest.chainId === lineChainId &&
          manifest.addresses.some((entry) => entry.toLowerCase() === target.toLowerCase());
        return (
          <div key={`${line.label}-${i}`} className="clear-sign-line">
            <div className="clear-sign-label">{line.label}</div>
            {lineChainId !== chainId ? (
              <div className="hint warn">
                Step network · {lineChain.label} ({lineChainId})
              </div>
            ) : null}
            {!creating && !validTo ? (
              <div className="hint warn">
                Destination is not a valid EVM address — stop and rebuild preview.
              </div>
            ) : null}
            {manifest && (
              <div className={manifestMatch ? "hint" : "hint warn"}>
                {checkingApproval ? "Spender" : "Contract"} {manifestMatch
                  ? "matches the module address list for this chain."
                  : "could not be matched to the module address list for this chain."}
              </div>
            )}
            {mintra?.functionName === "cancelListing" && <div className="hint">
              Mintra Marketplace V2 · Cancel listing {String(mintra.args[0])}
            </div>}
            {mintra?.functionName === "bulkBuyFromListing" && mintra.args[0].map((id, index) => (
              <div className="hint" key={index}>
                <div>Mintra Marketplace V2 · Buy listing {String(id)}</div>
                <div>NFT recipient <code>{mintra.args[1][index]}</code></div>
                <div>Quantity {String(mintra.args[2][index])}</div>
                <div>
                  Currency{" "}
                  {mintra.args[3][index]?.toLowerCase() === MINTRA_PLS_CURRENCY.toLowerCase()
                    ? "PLS"
                    : mintra.args[3][index]}
                </div>
                <div>Expected total price {String(mintra.args[4][index])} raw</div>
              </div>
            ))}
            {swap && <div className="hint">
              <div>{swap.router} · {swap.functionName}</div>
              <div>{swap.exactIn ? "Exact input" : "Maximum input"} {String(swap.input)} raw · {swap.exactIn ? "Minimum output" : "Exact output"} {String(swap.output)} raw</div>
              <div>Path {swap.path.join(" → ")}</div>
              <div>Deadline {String(swap.deadline)} (Unix seconds)</div>
            </div>}
            {listing && marketplace && <div className="hint">
              <div>Mintra Marketplace V2 · DirectListings · createListing</div>
              <div>Marketplace <code className="addr-verify">{marketplace.head}<span className="addr-mid">{marketplace.mid}</span>{marketplace.tail}</code></div>
              <div>NFT contract <code>{listing.assetContract}</code></div>
              <div>Token ID {String(listing.tokenId)} · Quantity {String(listing.quantity)}</div>
              <div>
                Currency{" "}
                {listing.currency.toLowerCase() === MINTRA_PLS_CURRENCY.toLowerCase()
                  ? "PLS"
                  : listing.currency}
              </div>
              <div>Price per token {String(listing.pricePerToken)} raw</div>
              <div>Start {String(listing.startTimestamp)} · End {String(listing.endTimestamp)} (Unix seconds)</div>
              <div>Reserved {listing.reserved ? "yes" : "no"}</div>
            </div>}
            {liquidity && <div className="hint">
              <div>PulseX V2 Router02 · deadline {liquidity.deadline.toString()} (Unix seconds)</div>
              {liquidity.details.map((detail, index) => <div key={index}>{detail}</div>)}
            </div>}
            {nativeSend ? (
              <div className="hint clear-sign-payto" title={checksumTo}>
                To{" "}
                {recipParts ? (
                  <code className="addr-verify">
                    <span className="addr-edge">{recipParts.head}</span>
                    <span className="addr-mid">{recipParts.mid}</span>
                    <span className="addr-edge">{recipParts.tail}</span>
                  </code>
                ) : (
                  checksumTo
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
                        {checksumTo}
                      </a>
                    ) : (
                      checksumTo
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
            {transfer && <div className="hint">Token transfer amount {transfer.amountRaw.toString()} raw</div>}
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
                  Amount {formatEther(line.valueWei)} {lineChain.currency} ({line.valueWei.toString()} wei)
                </>
              ) : tokenCall ? (
                <>
                  Native send {formatEther(line.valueWei)} {lineChain.currency}
                </>
              ) : (
                <>
                  Send amount{" "}
                  {line.valueWei > 0n
                    ? `${formatEther(line.valueWei)} ${lineChain.currency}`
                    : `0 ${lineChain.currency}`}
                </>
              )}
            </div>
            {!nativeSend ? (
              <div className="hint">
                Data {bytes} bytes · id {selector}
                {isApprove ? " · approve" : transfer ? " · transfer" : ""}
              </div>
            ) : null}
          </div>
        );
      })}
      <ClearSignBalanceDeltaStrip lines={lines} />
      {foot ? <div className="hint law">{foot}</div> : null}
    </div>
  );
}
