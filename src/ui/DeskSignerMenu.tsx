/**
 * Compact signer chip — Connect / paste / Practice in a popover.
 * Replaces the sprawling LabAddressBar on the primary topbar row.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { getAddress, isAddress } from "viem";
import { ANVIL_ACCOUNT_0 as ANVIL_LAB_HD_0 } from "../lab/anvilAddress";
import { useDesk } from "../desk/DeskContext";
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
import {
  exportAddressFromGesture,
  isSuiteConnectInited,
  resetSuiteConnect,
  warmSuiteModule,
} from "../trezor/suiteConnect";
import { plainConnectError } from "../trezor/plainConnectError";
import { ReceiveQrFace } from "./ReceiveQrFace";

/** Foundry / Anvil account #0 — for local test-chain practice only. */
export { ANVIL_LAB_HD_0 };

type PasteResult =
  | { ok: true; address: string }
  | { ok: false; error: string };

function normalizePaste(raw: string): PasteResult {
  const t = raw.trim();
  if (!t) return { ok: false, error: "Paste a valid 0x address" };
  const body = /^0x/i.test(t) ? t.slice(2) : t;
  if (!/^[0-9a-fA-F]{40}$/.test(body)) {
    return { ok: false, error: "Paste a valid 0x address" };
  }
  const with0x = `0x${body}`;
  const isMonoCase = /^[0-9a-f]{40}$/.test(body) || /^[0-9A-F]{40}$/.test(body);
  if (!isMonoCase && !isAddress(with0x, { strict: true })) {
    return { ok: false, error: "Address checksum is invalid — check for a typo" };
  }
  return { ok: true, address: getAddress(with0x.toLowerCase()) };
}

function shortAddr(address: string): string {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function DeskSignerMenu() {
  const { address, addressSource, setAddress, chainId, rpcUrl } = useDesk();
  const detailsRef = useRef<HTMLDetailsElement | null>(null);
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<"trezor" | "injected" | null>(null);
  const busy = connecting !== null;
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [pickRdns, setPickRdns] = useState<string>("");
  const [trezorAccount, setTrezorAccount] = useState(0);
  const [showReceive, setShowReceive] = useState(false);
  const mountedRef = useRef(true);
  const connectEpochRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      connectEpochRef.current += 1;
    };
  }, []);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- discover once on mount
  }, []);

  const close = useCallback(() => {
    if (detailsRef.current) detailsRef.current.open = false;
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
    setHint(
      local
        ? "Practice money · local test chain armed"
        : "Practice money set — pick Network → Anvil :8545 to send fake txs",
    );
    close();
  }, [applyLab, close, rpcUrl]);

  const applyPasted = useCallback(() => {
    const res = normalizePaste(draft);
    if (!res.ok) {
      setHint(res.error);
      return;
    }
    applyLab(res.address);
    close();
  }, [applyLab, close, draft]);

  const connectTrezor = useCallback(async () => {
    const epoch = ++connectEpochRef.current;
    setConnecting("trezor");
    setHint(null);
    try {
      if (!isSuiteConnectInited()) {
        const warm = await warmSuiteModule();
        if (!mountedRef.current || connectEpochRef.current !== epoch) return;
        if (!warm.ok) {
          setHint(plainConnectError(warm.error));
          return;
        }
      }
      const result = await exportAddressFromGesture(trezorAccount);
      if (!mountedRef.current || connectEpochRef.current !== epoch) return;
      if (!result.ok) {
        setHint(plainConnectError(result.error));
        return;
      }
      setPreferredInjectedProvider(null);
      rememberInjectRdns(null);
      setAddress(result.address, result.derivationPath);
      setDraft(result.address);
      setHint(null);
      close();
    } catch (e) {
      if (!mountedRef.current || connectEpochRef.current !== epoch) return;
      setHint(e instanceof Error ? e.message : "Trezor / Suite connect failed");
    } finally {
      if (mountedRef.current && connectEpochRef.current === epoch) {
        setConnecting(null);
      }
    }
  }, [close, setAddress, trezorAccount]);

  const connectBrowser = useCallback(async () => {
    const epoch = ++connectEpochRef.current;
    setConnecting("injected");
    setHint(null);
    let attached = false;
    try {
      let list = wallets;
      if (list.length === 0) {
        list = await discoverEip6963Wallets();
        if (!mountedRef.current || connectEpochRef.current !== epoch) return;
        setWallets(list);
      }
      const picked = list.find((w) => w.rdns === pickRdns) || list[0] || null;
      if (!picked) {
        setHint(injectedProviderHint());
        return;
      }
      // Request accounts first so locked wallets authorize before chain switch.
      const accounts = await requestInjectedAccounts(picked.provider);
      if (!mountedRef.current || connectEpochRef.current !== epoch) return;
      const first = accounts[0];
      if (!first || !isAddress(first, { strict: false })) {
        setHint("Wallet returned no account");
        return;
      }
      setPreferredInjectedProvider(picked.provider);
      rememberInjectRdns(picked.rdns);
      setPickRdns(picked.rdns);
      attached = true;
      let chainHint: string | null = null;
      try {
        await ensureInjectedChain(chainId, rpcUrl, picked.provider);
      } catch (e) {
        chainHint =
          e instanceof Error
            ? e.message
            : "Wallet connected, but network switch was not approved";
      }
      if (!mountedRef.current || connectEpochRef.current !== epoch) return;
      setAddress(first, "injected");
      setDraft(first);
      setHint(chainHint);
      if (!chainHint) close();
    } catch (e) {
      if (!attached && addressSource !== "injected") {
        setPreferredInjectedProvider(null);
        rememberInjectRdns(null);
      }
      if (!mountedRef.current || connectEpochRef.current !== epoch) return;
      setHint(e instanceof Error ? e.message : "Browser wallet connect failed");
    } finally {
      if (mountedRef.current && connectEpochRef.current === epoch) {
        setConnecting(null);
      }
    }
  }, [addressSource, chainId, close, pickRdns, rpcUrl, setAddress, wallets]);

  const clear = useCallback(() => {
    connectEpochRef.current += 1;
    setConnecting(null);
    setHint(null);
    setDraft("");
    setShowReceive(false);
    setPreferredInjectedProvider(null);
    rememberInjectRdns(null);
    if (addressSource === "trezor") {
      resetSuiteConnect();
    }
    setAddress(null);
  }, [addressSource, setAddress]);

  useEffect(() => {
    if (addressSource !== "injected") return;
    const provider = getInjectedProvider() as Eip1193Provider | null;
    if (!provider?.on) return;

    const onAccounts = (raw: unknown) => {
      const list = Array.isArray(raw) ? raw : [];
      const next = typeof list[0] === "string" ? list[0] : null;
      if (!next) {
        clear();
        setHint("Browser wallet disconnected");
        return;
      }
      if (!isAddress(next, { strict: false })) return;
      setShowReceive(false);
      setAddress(next, "injected");
      setDraft(next);
    };

    const onDisconnect = () => {
      clear();
      setHint("Browser wallet disconnected");
    };

    provider.on("accountsChanged", onAccounts);
    provider.on("disconnect", onDisconnect);
    return () => {
      provider.removeListener?.("accountsChanged", onAccounts);
      provider.removeListener?.("disconnect", onDisconnect);
    };
  }, [addressSource, clear, pickRdns, setAddress]);

  const active = Boolean(address && addressSource);
  const practiceAccount = addressSource === "lab" && address?.toLowerCase() === ANVIL_LAB_HD_0.toLowerCase();
  const face = active
    ? `${signerSourceLabel(addressSource)} · ${shortAddr(address!)}`
    : "Connect";

  return (
    <details
      ref={detailsRef}
      className="topbar-desk-menu desk-signer-menu nodrag"
      title="Trezor via Suite · MetaMask/Rabby · paste · Practice. Perch is not the Suite door."
    >
      <summary
        className={active ? "desk-signer-summary live" : "desk-signer-summary"}
      >
        {face}
      </summary>
      <div className="topbar-desk-menu-body desk-signer-body">
        {!active ? (
          <>
            <label className="desk-signer-field" title="m/44'/60'/0'/0/n">
              Trezor acct
              <select
                className="lab-wallet-pick"
                aria-label="Trezor account index"
                value={trezorAccount}
                disabled={busy}
                onChange={(e) => setTrezorAccount(Number(e.target.value) || 0)}
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="primary"
              onClick={() => void connectTrezor()}
              disabled={busy}
              title="Connect → Suite Desktop/Web → device · uses account index above"
            >
              {connecting === "trezor" ? "Confirm in Suite…" : "Connect Trezor (Suite)"}
            </button>
            {wallets.length > 1 ? (
              <label className="desk-signer-field">
                Wallet
                <select
                  className="lab-wallet-pick"
                  value={pickRdns}
                  onChange={(e) => setPickRdns(e.target.value)}
                >
                  {wallets.map((w) => (
                    <option key={w.rdns} value={w.rdns}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <button
              type="button"
              onClick={() => void connectBrowser()}
              disabled={busy}
            >
              {connecting === "injected" ? "Connecting browser wallet…" : "Browser wallet"}
            </button>
            <label className="desk-signer-field">
              Paste address
              <input
                className="lab-addr-input"
                type="text"
                placeholder="0x…"
                disabled={busy}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyPasted();
                }}
                spellCheck={false}
                autoComplete="off"
              />
            </label>
            <button type="button" onClick={applyPasted} disabled={busy}>
              Use pasted
            </button>
            <button
              type="button"
              onClick={applyAnvil0}
              disabled={busy}
              title="Fake practice money — Anvil :8545 to send"
            >
              Test/demo HD · Anvil practice
            </button>
          </>
        ) : (
          <>
            <div className="hint addr-live" title={address ?? undefined}>
              {signerSourceLabel(addressSource)} · {shortAddr(address!)}
            </div>
            <button
              type="button"
              disabled={!address || practiceAccount}
              title={
                practiceAccount ? "Public Anvil practice account. Use local test funds only." : address
                  ? "Phone QR · buy on CEX → scan → send here"
                  : "Connect first"
              }
              onClick={() => setShowReceive((v) => !v)}
            >
              {showReceive ? "Hide receive" : "Receive / QR"}
            </button>
            {showReceive && address && !practiceAccount ? (
              <div className="desk-signer-receive nodrag">
                <ReceiveQrFace
                  address={address}
                  hint={
                    addressSource === "trezor"
                      ? "Buy on Coinbase on your phone → scan → send to this Trezor. Desk stays on the PC."
                      : addressSource === "lab"
                        ? "Pasted practice address. Verify the full address with its owner."
                        : "Verify this browser wallet address before sending."
                  }
                />
              </div>
            ) : null}
            <button type="button" onClick={clear}>
              Disconnect
            </button>
          </>
        )}
        {hint ? <div className="hint warn">{hint}</div> : null}
      </div>
    </details>
  );
}
