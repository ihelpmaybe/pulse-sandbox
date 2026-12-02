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
  const { rpcUrl } = useDesk();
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
  }, [addr]);

  const onReadView = useCallback(async () => {
    if (!face || !viewFn) return;
    const item = face.abi.find((a) => a.name === viewFn);
    if (item?.inputs?.length) {
      setViewErr("args not wired — pick a zero-arg view");
      return;
    }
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
          onKeyDown={(e) => {
            if (e.key === "Enter") void dig();
          }}
          placeholder="0x…"
          spellCheck={false}
        />
      </label>
      <div className="abi-face-bar">
        <button type="button" disabled={busy} onClick={() => void dig()}>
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
              onClick={() => setAddr(a)}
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
              {face.views.map((v) => (
                <li key={v}>
                  <button
                    type="button"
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