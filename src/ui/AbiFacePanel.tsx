/**
 * Dig a contract's verified ABI — write functions = what we can clear-sign.
 */
import { useCallback, useState } from "react";
import {
  fetchContractFace,
  formatWriteFace,
  type ContractFace,
} from "../chain/abiFace";

export function AbiFacePanel() {
  const [addr, setAddr] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [face, setFace] = useState<ContractFace | null>(null);

  const dig = useCallback(async () => {
    setBusy(true);
    setErr(null);
    setFace(null);
    const r = await fetchContractFace(addr);
    setBusy(false);
    if (!r.ok) {
      setErr(r.error);
      return;
    }
    setFace(r);
  }, [addr]);

  return (
    <details className="abi-face nodrag">
      <summary>ABI face (scan writes)</summary>
      <div className="hint law">
        Verified getabi → write list = Clear-Sign candidates. Unverified =
        door/guess.
      </div>
      <label className="hint">
        Contract
        <input
          value={addr}
          onChange={(e) => setAddr(e.target.value)}
          placeholder="0x…"
          spellCheck={false}
        />
      </label>
      <button type="button" disabled={busy} onClick={() => void dig()}>
        {busy ? "Digging…" : "Dig ABI"}
      </button>
      {err ? <div className="hint law">{err}</div> : null}
      {face ? (
        <div className="hint">
          <div>
            {face.contractName || "contract"} ·{" "}
            {face.verified ? "verified" : "?"} · {face.writes.length} writes ·{" "}
            {face.views.length} views
          </div>
          <div className="law">W {formatWriteFace(face)}</div>
          <ul className="abi-write-list">
            {face.writes.map((w) => (
              <li key={`${w.name}-${w.inputs}`}>
                {w.name}({w.inputs}) [{w.stateMutability}]
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </details>
  );
}
