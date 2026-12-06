import { useState } from "react";
import { isAddress, type Address } from "viem";
import { explorerTokenUrl } from "../lib/blockscout";

const storageKey = "pulse-desk:369:favorite-token-contracts";

function readFavorites(): Address[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((value): value is Address => typeof value === "string" && isAddress(value))
      : [];
  } catch {
    return [];
  }
}

export function ExplorerContracts({ origin, recent }: { origin: string; recent: Address[] }) {
  const [favorites, setFavorites] = useState(readFavorites);
  const [sessionOnly, setSessionOnly] = useState(false);

  function toggle(contract: Address) {
    const next = favorites.includes(contract)
      ? favorites.filter((value) => value !== contract)
      : [...favorites, contract];
    setFavorites(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSessionOnly(false);
    } catch {
      setSessionOnly(true);
    }
  }

  function row(contract: Address) {
    const saved = favorites.includes(contract);
    return (
      <div key={contract}>
        <a href={explorerTokenUrl(origin, contract)} target="_blank" rel="noopener noreferrer" title={contract}>
          {contract.slice(0, 8)}…{contract.slice(-6)}
        </a>{" "}
        <button type="button" onClick={() => toggle(contract)} aria-label={`${saved ? "Unpin" : "Pin"} ${contract}`}>
          {saved ? "Unpin" : "Pin"}
        </button>
      </div>
    );
  }

  const unpinned = recent.filter((contract) => !favorites.includes(contract));
  if (!favorites.length && !unpinned.length && !sessionOnly) return null;
  return (
    <div className="hint nodrag">
      {favorites.length > 0 && <details open><summary>Favorite token contracts ({favorites.length})</summary>{favorites.map(row)}</details>}
      {unpinned.length > 0 && <details><summary>Recent token contracts ({unpinned.length})</summary>{unpinned.map(row)}</details>}
      {sessionOnly && <span role="status">Favorite changes could only be saved for this session.</span>}
    </div>
  );
}
