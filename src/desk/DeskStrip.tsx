import { useMemo } from "react";
import type { Node } from "@xyflow/react";
import { useDesk } from "./DeskContext";
import { DeskStampButton } from "./DeskStampButton";
import { GasStrip } from "./GasStrip";
import { tallyDeskFees } from "./deskFeeTally";
import { deskStripCue } from "./deskStripCue";
import { deskChainProfile } from "../modules/desk-chains";

type Props = {
  nodes: Node[];
  /** Brief “saved” after manual Save desk. */
  saveFlash?: boolean;
};

/** Quiet status line — chain · gas, plus the path score once a buy is on the map. RPC lives in the top corner. */
export function DeskStrip({ nodes, saveFlash }: Props) {
  const { chainId, rpcUrl, coin, address } = useDesk();
  const tally = useMemo(() => tallyDeskFees(nodes), [nodes]);
  const cue = useMemo(
    () => deskStripCue(chainId, address, tally),
    [address, chainId, tally],
  );

  const chainFace = useMemo(() => {
    const p = deskChainProfile(chainId);
    return p.label || `chain ${chainId}`;
  }, [chainId]);

  return (
    <div className="desk-strip desk-strip-quiet">
      <span title={`chainId ${chainId}`}>
        {chainFace}
        <span className="sep"> · </span>
        {chainId}
      </span>
      <span className="sep">·</span>
      <span className="coin">
        <img src={coin.logo} alt="" width={14} height={14} />
        {coin.symbol}
      </span>
      <span className="sep">·</span>
      <GasStrip key={`${chainId}:${rpcUrl}`} />
      <DeskStampButton nodes={nodes} />
      {cue.text ? (
        <span className="fee-face" title={cue.title}>
          {cue.text}
        </span>
      ) : null}
      {saveFlash ? (
        <span className="desk-save-flash" aria-live="polite">
          saved
        </span>
      ) : null}
    </div>
  );
}
