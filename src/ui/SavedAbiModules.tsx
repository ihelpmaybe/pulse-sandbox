import { useState } from "react";
import { isAddress } from "viem";
import { ethReadView, isAbiRead, type AbiItem, type ContractFace } from "../chain/abiFace";

const prefix = "pulse-abi-module-369-v1:";
type SavedView = { address: string; item: AbiItem };

function canRead(item: AbiItem | undefined) {
  return !!item && isAbiRead(item) && typeof item.name === "string" &&
    Array.isArray(item.inputs) && item.inputs.length === 0 && !!item.outputs?.length;
}

function storageKey(view: SavedView) {
  return prefix + view.address.toLowerCase() + ":" + view.item.name;
}

function loadViews(): SavedView[] {
  const views: SavedView[] = [];
  try {
    for (const key of Object.keys(localStorage).filter(key => key.startsWith(prefix))) {
      try {
        const view = JSON.parse(localStorage.getItem(key) ?? "null");
        if (view && typeof view.address === "string" && isAddress(view.address) &&
          canRead(view.item) && storageKey(view) === key) views.push(view);
      } catch { /* Ignore a damaged entry. */ }
    }
  } catch { /* Storage may be unavailable. */ }
  return views;
}

function SavedModule({ view, rpcUrl, remove }: { view: SavedView; rpcUrl: string; remove: () => void }) {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  async function read() {
    setBusy(true);
    setResult("");
    try {
      const value = await ethReadView(rpcUrl, view.address, [view.item], view.item.name!);
      setResult(value.ok ? value.label : value.error);
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Contract read failed.");
    } finally {
      setBusy(false);
    }
  }
  return <li>
    <code>{view.address}</code>{" "}
    <button type="button" disabled={busy} onClick={() => void read()}>
      {busy ? "Reading…" : `Read ${view.item.name}()`}
    </button>{" "}
    <button type="button" onClick={remove}>Remove</button>
    <output>{result}</output>
  </li>;
}

export function SavedAbiModules({ face, selected, rpcUrl }: {
  face: ContractFace | null; selected: string; rpcUrl: string;
}) {
  const [views, setViews] = useState(loadViews);
  const [error, setError] = useState("");
  const item = face?.abi.find(item => item.name === selected && canRead(item));
  const candidate = face && item ? { address: face.address, item } : null;
  function update(view: SavedView, remove: boolean) {
    try {
      if (remove) localStorage.removeItem(storageKey(view));
      else localStorage.setItem(storageKey(view), JSON.stringify(view));
      setViews(loadViews());
      setError("");
    } catch { setError("Could not update saved modules in browser storage."); }
  }
  return <>
    {candidate && <button type="button" onClick={() => update(candidate, false)}>
      Save {selected}() as desk module
    </button>}
    {error && <p role="alert">{error}</p>}
    {views.length > 0 && <details open>
      <summary>Saved ABI modules · PulseChain · read only</summary>
      <ul>{views.map(view => <SavedModule key={storageKey(view) + JSON.stringify(view.item.outputs)}
        view={view} rpcUrl={rpcUrl} remove={() => update(view, true)} />)}</ul>
    </details>}
  </>;
}
