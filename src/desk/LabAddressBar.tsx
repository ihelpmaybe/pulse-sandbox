import { useCallback, useEffect, useState } from "react";
import { isAddress } from "viem";
import { useDesk } from "./DeskContext";
import {
  ensureInjectedChain,
  getInjectedProvider,
  injectedProviderHint,
  requestInjectedAccounts,
  setPreferredInjectedProvider,
  type Eip1193Provider,
} from "../wallet/eip1193";
import {
  discoverEip6963Wallets,
  type DiscoveredWallet,
} from "../wallet/eip6963";
import { readInjectRdns, rememberInjectRdns } from "../wallet/injectSession";
import { signerSourceLabel } from "../wallet/signerLabel";

/** Foundry / Anvil account #0 — for local test-chain practice only. */
export const ANVIL_LAB_HD_0 =
  "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" as const;

function normalizePaste(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  const with0x = t.startsWith("0x") ? t : `0x${t}`;
  return isAddress(with0x, { strict: false }) ? with0x : null;
}

export function LabAddressBar() {
  const { address, addressSource, setAddress, chainId, rpcUrl } = useDesk();
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [pickRdns, setPickRdns] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    void discoverEip6963Wallets(400).then((list) => {
      if (cancelled) return;
      setWallets(list);
      const remembered = readInjectRdns();
      const pick =
        (remembered && list.find((w) => w.rdns === remembered)) || list[0];
      if (pick) {
        setPickRdns(pick.rdns);
        if (addressSource === "injected" || remembered) {
          setPreferredInjectedProvider(pick.provider);
        }
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- discover once on mount + rebind
  }, []);

  const applyLab = useCallback(
    (addr: string) => {
      setHint(null);
      setPreferredInjectedProvider(null);
      rememberInjectRdns(null);
      setAddress(addr, "lab");
      setDraft(addr);
    },
    [setAddress],
  );

  const applyAnvil0 = useCallback(() => {
    applyLab(ANVIL_LAB_HD_0);
    const local =
      /:8545\b/.test(rpcUrl) || /127\.0\.0\.1|localhost/i.test(rpcUrl);
    if (!local) {
      setHint(
        "Practice money set — pick Network → Anvil :8545 to send fake txs (else preview only)",
      );
    } else {
      setHint("Practice money · local test chain armed");
    }
  }, [applyLab, rpcUrl]);

  const applyPasted = useCallback(() => {
    const n = normalizePaste(draft);
    if (!n) {
      setHint("Paste a valid 0x address");
      return;
    }
    applyLab(n);
  }, [applyLab, draft]);

  const connectBrowser = useCallback(async () => {
    setBusy(true);
    setHint(null);
    try {
      let list = wallets;
      if (list.length === 0) {
        list = await discoverEip6963Wallets();
        setWallets(list);
      }
      const picked =
        list.find((w) => w.rdns === pickRdns) || list[0] || null;
      if (!picked) {
        setHint(injectedProviderHint());
        return;
      }
      setPreferredInjectedProvider(picked.provider);
      rememberInjectRdns(picked.rdns);
      setPickRdns(picked.rdns);
      await ensureInjectedChain(chainId, rpcUrl, picked.provider);
      const accounts = await requestInjectedAccounts(picked.provider);
      const first = accounts[0];
      if (!first || !isAddress(first, { strict: false })) {
        setHint("Wallet returned no account");
        return;
      }
      setAddress(first, "injected");
      setDraft(first);
      setHint(null);
    } catch (e) {
      setHint(e instanceof Error ? e.message : "Browser wallet connect failed");
    } finally {
      setBusy(false);
    }
  }, [chainId, pickRdns, rpcUrl, setAddress, wallets]);

  const clear = useCallback(() => {
    setHint(null);
    setDraft("");
    setPreferredInjectedProvider(null);
    rememberInjectRdns(null);
    setAddress(null);
  }, [setAddress]);

  useEffect(() => {
    if (addressSource !== "injected") return;
    const provider = getInjectedProvider() as Eip1193Provider | null;
    if (!provider?.on) return;

    const onAccounts = (raw: unknown) => {
      const list = Array.isArray(raw) ? raw : [];
      const next = typeof list[0] === "string" ? list[0] : null;
      if (!next) {
        setPreferredInjectedProvider(null);
        rememberInjectRdns(null);
        setAddress(null);
        setDraft("");
        setHint("Browser wallet disconnected");
        return;
      }
      if (!isAddress(next, { strict: false })) return;
      setAddress(next, "injected");
      setDraft(next);
    };

    provider.on("accountsChanged", onAccounts);
    return () => {
      provider.removeListener?.("accountsChanged", onAccounts);
    };
  }, [addressSource, setAddress]);

  const active = Boolean(address && addressSource);
  const shortAddr =
    address && address.length >= 12
      ? `${address.slice(0, 6)}…${address.slice(-4)}`
      : address;

  return (
    <div
      className="lab-address-bar"
      title="Got MetaMask/Rabby? Connect wallet. Got Trezor? use the Trezor Wallet module — Receive QR lives there. Practice money = fake local test only."
    >
      <span className="lab-chip">Signer</span>
      {active ? (
        <span
          className="lab-addr-short addr-live"
          title={`${signerSourceLabel(addressSource)} · full address on Trezor Wallet → Receive`}
        >
          {signerSourceLabel(addressSource)} · {shortAddr}
        </span>
      ) : (
        <input
          className="lab-addr-input"
          type="text"
          placeholder="0x… paste test address"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") applyPasted();
          }}
          spellCheck={false}
          autoComplete="off"
        />
      )}
      {wallets.length > 1 && !active ? (
        <select
          className="lab-wallet-pick nodrag"
          value={pickRdns}
          onChange={(e) => setPickRdns(e.target.value)}
          title="Pick which browser wallet extension to use"
        >
          {wallets.map((w) => (
            <option key={w.rdns} value={w.rdns}>
              {w.name}
            </option>
          ))}
        </select>
      ) : null}
      {!active ? (
        <>
          <button
            type="button"
            onClick={() => void connectBrowser()}
            disabled={busy}
            title="MetaMask, Rabby, Frame, Ledger Live inject, etc."
          >
            {busy ? "Connecting…" : "Connect wallet"}
          </button>
          <button type="button" onClick={applyPasted}>
            Use pasted
          </button>
          <button
            type="button"
            onClick={applyAnvil0}
            title="Fake practice money — needs local test network Anvil :8545 to send; never your real seed"
          >
            Practice money
          </button>
        </>
      ) : (
        <button type="button" onClick={clear}>
          Clear
        </button>
      )}
      {hint ? <span className="lab-hint">{hint}</span> : null}
    </div>
  );
}
