/**
 * Desktop desk receive QR — phone scans to send (e.g. Coinbase → Trezor address).
 * Sandbox is not a mobile app; the screen is the bridge.
 * hours-022: QR + face name the armed chain (EIP-681 with chain id).
 */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { isAddress } from "viem";
import { useDesk } from "../desk/DeskContext";
import { splitAddrForVerify } from "../lib/addressDefense";
import { deskChainProfile } from "../modules/desk-chains";

type Props = {
  address: string | null;
  /** Short cue under the QR */
  hint?: string | null;
};

export function ReceiveQrFace({ address, hint }: Props) {
  const { chainId } = useDesk();
  if (!address) return null;
  const raw = address.trim();
  const parts = isAddress(raw) ? splitAddrForVerify(raw) : null;
  if (!parts) {
    return <div className="hint law">Enter a valid receive address to show its QR.</div>;
  }
  return (
    <ReceiveDestination
      key={`${chainId}:${parts.checksum}`}
      parts={parts}
      chainId={chainId}
      hint={hint}
    />
  );
}

function ReceiveDestination({ parts, chainId, hint }: {
  parts: NonNullable<ReturnType<typeof splitAddrForVerify>>;
  chainId: ReturnType<typeof useDesk>["chainId"];
  hint?: string | null;
}) {
  const chain = deskChainProfile(chainId);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  /** EIP-681 — embeds chain so wallet apps don't default to the wrong net. */
  const qrPayload = `ethereum:${parts.checksum}@${chainId}`;

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(qrPayload, {
      width: 160,
      margin: 1,
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url);
          setErr(null);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setDataUrl(null);
          setErr(e instanceof Error ? e.message : "QR failed");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [qrPayload]);

  const onCopy = () => {
    void navigator.clipboard.writeText(parts.checksum).then(() => {
      setCopied(true);
      setErr(null);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="receive-qr-face nodrag" title={parts.checksum}>
      <div className="hint addr-live">
        Receive on {chain.label} · chainId {chainId} · check middle before phone
        send
      </div>
      {dataUrl ? (
        <img
          src={dataUrl}
          width={160}
          height={160}
          alt={`Receive QR · ${chain.label} ${chainId}`}
        />
      ) : (
        <div className="hint">{err || "QR…"}</div>
      )}
      <div className="hint">
        <code className="addr-verify">
          <span className="addr-edge">{parts.head}</span>
          <span className="addr-mid">{parts.mid}</span>
          <span className="addr-edge">{parts.tail}</span>
        </code>
      </div>
      <button type="button" className="ghost" onClick={onCopy}>
        {copied ? "Copied full address" : "Copy full address"}
      </button>
      <div className="hint law">
        {hint ??
          `Scan with your phone and verify the receive address on ${chain.label} (${chainId}).`}
      </div>
      <div className="hint law">
        Wrong network on the phone = lost funds · QR encodes chainId {chainId}{" "}
        only
      </div>
    </div>
  );
}
