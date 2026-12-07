import { useState } from "react";
import type { PulsexFarmPoolRow } from "../chain/pulsexFarmRead";

type Props = {
  pools: PulsexFarmPoolRow[];
  pair?: string | null;
  pid: string;
  onPick: (row: PulsexFarmPoolRow) => void;
};

export function FarmPoolPicker({ pools, pair, pid, onPick }: Props) {
  const [showAll, setShowAll] = useState(false);
  const forPair = Boolean(pair) && !showAll;
  const visible = forPair
    ? pools.filter(row => row.lpToken.toLowerCase() === pair?.toLowerCase())
    : pools;
  return <>
    {pair && <label className="hint">
      <input type="checkbox" checked={forPair} onChange={e => setShowAll(!e.target.checked)} />
      Only pools for the open LP pair
    </label>}
    {visible.length === 0 && <p className="hint">
      {forPair ? "No matching pool in the loaded catalog." : "No pools in the loaded catalog."}
    </p>}
    <div className="nine-mm-extras-grid pulsex-farm-catalog" role="group" aria-label="MasterChef pools">
      {visible.map(row => (
        <button key={row.pid} type="button" title={row.lpToken}
          className={`nodrag${String(row.pid) === pid ? " primary" : ""}`}
          onClick={() => onPick(row)}>
          <span className="hint" style={{ display: "block", margin: 0 }}>pid {row.pid}</span>
          <span style={{ fontSize: "0.85em" }}>{row.label}</span>
          <span className="hint" style={{ display: "block", margin: 0 }}>
            Allocation points: {row.allocPoint.toString()}
          </span>
        </button>
      ))}
    </div>
  </>;
}
