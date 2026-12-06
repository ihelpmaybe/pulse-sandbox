/**
 * Dig a contract's verified ABI — write functions = what we can clear-sign.
 */
import { useCallback, useMemo, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { SavedAbiModules } from "./SavedAbiModules";
import { getAddress, isAddress, parseAbiItem } from "viem";
import {
  contractSourceUrl,
  ethReadView,
  faceFromAbi,
  fetchContractFace,
  formatWriteFace,
  isAbiRead,
  readRecentAbiAddresses,
  rememberAbiDigAddress,
  type AbiItem,
  type ContractFace,
} from "../chain/abiFace";

export function AbiViewList({ abi, selected, busy, onSelect }: {
  abi: AbiItem[];
  selected: string;
  busy: boolean;
  onSelect: (name: string) => void;
}) {
  const views = abi.filter(item => item.name && isAbiRead(item))
    .sort((a, b) => a.name!.localeCompare(b.name!));
  return (
    <ul className="abi-view-list">
      {views.map((item, index) => {
        const name = item.name!;
        const inputs = item.inputs ?? [];
        const callable = inputs.length === 0;
        return (
          <li key={index}>
            <button type="button" disabled={busy || !callable}
              className={callable && selected === name ? "picked" : undefined}
              onClick={() => onSelect(name)}>
              {name}({inputs.map(input => input.type).join(", ")})
            </button>
            {!callable && <span className="hint"> Requires arguments</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function AbiFacePanel() {
  const { chainId, rpcUrl } = useDesk();
  if (chainId !== 369) return <div className="hint">Select PulseChain (369) to read contracts with the PulseScan ABI.</div>;
  return <PulseAbiReader key={rpcUrl} rpcUrl={rpcUrl} />;
}

function PulseAbiReader({ rpcUrl }: { rpcUrl: string }) {
  const [addr, setAddr] = useState("");
  const [fragment, setFragment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [face, setFace] = useState<ContractFace | null>(null);
  const [viewFn, setViewFn] = useState("");
  const [viewBusy, setViewBusy] = useState(false);
  const [viewErr, setViewErr] = useState<string | null>(null);
  const [viewOut, setViewOut] = useState<string | null>(null);

  const recent = useMemo(() => readRecentAbiAddresses(), [face]);

  function importView() {
    setFace(null);
    setViewOut(null);
    setViewErr(null);
    setViewFn("");
    if (!isAddress(addr.trim())) { setErr("Enter a valid contract address."); return; }
    try {
      const item = parseAbiItem(fragment.trim());
      if (item.type !== "function" || !["view", "pure"].includes(item.stateMutability)
        || item.inputs.length || !item.outputs.length) throw new Error();
      const abi = [{ ...item, inputs: [], outputs: [...item.outputs] }];
      setFace(faceFromAbi(getAddress(addr.trim()), abi, "Imported fragment", false));
      setViewFn(item.name);
      setErr(null);
    } catch {
      setErr("Bad ABI fragment. Enter a zero-argument view or pure function with a return type.");
    }
  }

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
      r.abi.some(item => isAbiRead(item) && item.name === name && !item.inputs?.length)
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
      setViewErr("Contract read failed · " + r.error);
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
            Open in PulseScan
          </a>
        ) : null}
        {face?.verified && (
          <a href={contractSourceUrl(face.address)} target="_blank" rel="noreferrer">
            Verified source (JSON)
          </a>
        )}
      </div>
      <label>Custom view signature
        <input value={fragment} disabled={busy || viewBusy}
          placeholder="function symbol() view returns (string)"
          onChange={e => { setFragment(e.target.value); setFace(null); setErr(null); }} />
      </label>
      <button type="button" disabled={busy || viewBusy || !fragment.trim()} onClick={importView}>Import view</button>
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
            {face.verified ? "verified" : "user supplied"} · {face.writes.length} writes ·{" "}
            {face.views.length} views
          </div>
          <div className="law">W {formatWriteFace(face)}</div>
          <details className="abi-views-fold" open>
            <summary>Views ({face.views.length})</summary>
            <AbiViewList abi={face.abi} selected={viewFn} busy={viewBusy}
              onSelect={name => {
                setViewFn(name);
                setViewOut(null);
                setViewErr(null);
              }} />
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
              {viewOut != null && explorer ? (
                <>
                  <div className="abi-view-out" title={viewOut}>
                    {viewOut.length > 120
                      ? `${viewOut.slice(0, 120)}…`
                      : viewOut}
                  </div>
                  <a href={explorer} target="_blank" rel="noreferrer">
                    View contract on PulseScan
                  </a>
                </>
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
      <SavedAbiModules face={face} selected={viewFn} rpcUrl={rpcUrl} />
    </details>
  );
}
