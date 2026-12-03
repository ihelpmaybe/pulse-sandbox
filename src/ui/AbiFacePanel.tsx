/**
 * Dig a contract's verified ABI — write functions = what we can clear-sign.
 */
import { useCallback, useMemo, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import {
  ethReadView,
  fetchContractFace,
  formatWriteFace,
  readRecentAbiAddresses,
  rememberAbiDigAddress,
  type ContractFace,
} from "../chain/abiFace";

export function AbiFacePanel() {
  const { chainId, rpcUrl } = useDesk();
  if (chainId !== 369) return <div className="hint">Select PulseChain (369) to read contracts with the PulseScan ABI.</div>;
  return <PulseAbiReader key={rpcUrl} rpcUrl={rpcUrl} />;
}

function PulseAbiReader({ rpcUrl }: { rpcUrl: string }) {
  const [addr, setAddr] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [face, setFace] = useState<ContractFace | null>(null);
  const [viewFn, setViewFn] = useState("");
  const [viewBusy, setViewBusy] = useState(false);
  const [viewErr, setViewErr] = useState<string | null>(null);
  const [viewOut, setViewOut] = useState<string | null>(null);

  const recent = useMemo(() => readRecentAbiAddresses(), [face]);

  const dig = useCallback(async () => {
    setBusy(true);
    setErr(null);
    setFace(null);
    setViewFn("");
    setViewOut(null);
    setViewErr(null);
    const r = await fetchContractFace(addr);
    setBusy(false);
    if (!r.ok) {
      setErr(r.error);
      return;
    }
    rememberAbiDigAddress(r.address);
    setAddr(r.address);
    setFace(r);
    const common = ["name", "symbol", "decimals", "totalSupply"].find(name =>
      r.abi.some(item => item.type === "function" && item.name === name &&
        (item.stateMutability === "view" || item.stateMutability === "pure") && !item.inputs?.length)
    );
    setViewFn(common ?? "");
  }, [addr]);

  const onReadView = useCallback(async () => {
    if (!face || !viewFn) return;
    setViewBusy(true);
    setViewErr(null);
    setViewOut(null);
    const r = await ethReadView(rpcUrl, face.address, face.abi, viewFn);
    setViewBusy(false);
    if (!r.ok) {
      setViewErr(r.error);
      return;
    }
    setViewOut(r.label);
  }, [face, viewFn, rpcUrl]);

  const explorer =
    face != null
      ? `https://scan.pulsechain.com/address/${face.address}`
      : addr.trim().match(/^0x[a-fA-F0-9]{40}$/)
        ? `https://scan.pulsechain.com/address/${addr.trim()}`
        : null;

  return (
    <details className="abi-face nodrag" open>
      <summary>Read contract fields</summary>
      <div className="hint law">
        Paste a PulseChain contract address to look up its verified ABI. Pick a field to read its current value.
      </div>
      <label className="hint">
        Contract
        <input
          value={addr}
          disabled={busy || viewBusy}
          onChange={(e) => { setAddr(e.target.value); setFace(null); setErr(null); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") void dig();
          }}
          placeholder="0x…"
          spellCheck={false}
        />
      </label>
      <div className="abi-face-bar">
        <button type="button" disabled={busy || viewBusy} onClick={() => void dig()}>
          {busy ? "Digging…" : "Dig ABI"}
        </button>
        {explorer ? (
          <a href={explorer} target="_blank" rel="noreferrer">
            scan
          </a>
        ) : null}
      </div>
      {recent.length > 0 ? (
        <div className="abi-recent hint">
          Recent{" "}
          {recent.map((a) => (
            <button
              key={a}
              type="button"
              className="abi-recent-pick"
              disabled={busy || viewBusy}
              onClick={() => { setAddr(a); setFace(null); setErr(null); }}
            >
              {a.slice(0, 10)}…
            </button>
          ))}
        </div>
      ) : null}
      {err ? <div className="hint law">{err}</div> : null}
      {face ? (
        <div className="abi-face-body">
          <div className="hint">
            {face.contractName || "contract"} ·{" "}
            {face.verified ? "verified" : "?"} · {face.writes.length} writes ·{" "}
            {face.views.length} views
          </div>
          <div className="law">W {formatWriteFace(face)}</div>
          <details className="abi-views-fold" open>
            <summary>Views ({face.views.length})</summary>
            <ul className="abi-view-list">
              {[...new Set(face.views)].map((v) => (
                <li key={v}>
                  <button
                    type="button"
                    disabled={viewBusy || !face.abi.some(item => item.name === v &&
                      item.type === "function" && (item.stateMutability === "view" || item.stateMutability === "pure") && !item.inputs?.length)}
                    className={viewFn === v ? "picked" : undefined}
                    onClick={() => {
                      setViewFn(v);
                      setViewOut(null);
                      setViewErr(null);
                    }}
                  >
                    {v}()
                  </button>
                </li>
              ))}
            </ul>
          </details>
          {viewFn ? (
            <div className="abi-view-read">
              <button
                type="button"
                disabled={viewBusy}
                onClick={() => void onReadView()}
              >
                {viewBusy ? "eth_call…" : `Read ${viewFn}`}
              </button>
              {viewErr ? <span className="law">{viewErr}</span> : null}
              {viewOut != null ? (
                <div className="abi-view-out" title={viewOut}>
                  {viewOut.length > 120
                    ? `${viewOut.slice(0, 120)}…`
                    : viewOut}
                </div>
              ) : null}
            </div>
          ) : null}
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
