/**
 * Thin Suite module — sandbox wire:
 * @trezor/connect-web v10 → Suite Desktop WS (:21335) or Suite Web popup.
 * No soft seed. Device transport owned by Suite.
 */
import TrezorConnectImport from "@trezor/connect-web";
import { isAddress } from "viem";
import { probeSuiteHttp, suiteHttpPresent } from "./trezorProbes";

type ConnectApi = typeof TrezorConnectImport & {
  ethereumGetAddress?: (p: unknown) => Promise<unknown>;
  getFeatures?: (p?: unknown) => Promise<unknown>;
  dispose?: () => void;
  cancel?: (reason?: string) => void;
};

function unwrapConnect(mod: unknown): ConnectApi {
  const hasInit = (x: unknown): x is ConnectApi =>
    !!x && typeof x === "object" && "init" in x;

  if (hasInit(mod)) return mod;
  const nest = mod as { default?: unknown };
  const d1 = nest.default;
  if (d1 && typeof d1 === "object" && d1 !== null && "default" in d1) {
    const d2 = (d1 as { default?: unknown }).default;
    if (hasInit(d2)) return d2;
  }
  if (hasInit(d1)) return d1;
  return mod as ConnectApi;
}

const TrezorConnect = unwrapConnect(TrezorConnectImport);

let initDone = false;
let initPromise: Promise<void> | null = null;
let initEpoch = 0;

export function isSuiteConnectInited(): boolean {
  return initDone;
}

export function resetSuiteConnect(): void {
  initEpoch += 1;
  initDone = false;
  initPromise = null;
  try {
    TrezorConnect.dispose?.();
  } catch {
    /* ignore */
  }
}

/** Suite Desktop up — prefer proxied /status, fall back to connect-ws. */
export async function probeSuiteDesktop(): Promise<"ok" | "missing" | "unknown"> {
  const http = await probeSuiteHttp();
  if (suiteHttpPresent(http)) return "ok";
  if (http.state === "down") return "missing";
  if (typeof window === "undefined" || typeof WebSocket === "undefined") {
    return "unknown";
  }

  try {
    const ws = new WebSocket("ws://127.0.0.1:21335/connect-ws");
    return await new Promise<"ok" | "missing">((resolve) => {
      let settled = false;
      const done = (v: "ok" | "missing") => {
        if (settled) return;
        settled = true;
        window.clearTimeout(kill);
        try {
          ws.close();
        } catch {
          /* ignore */
        }
        resolve(v);
      };
      /** Slow Suite boot can miss 800ms; 2.5s still fails closed if Desktop is down. */
      const kill = window.setTimeout(() => done("missing"), 2500);
      ws.addEventListener("open", () => done("ok"));
      ws.addEventListener("error", () => done("missing"));
      ws.addEventListener("close", () => done("missing"));
    });
  } catch {
    return "unknown";
  }
}

export async function ensureSuiteConnect(appName = "Pulse Sandbox"): Promise<void> {
  if (initDone) return;
  if (initPromise) return initPromise;

  const epoch = initEpoch;
  const pending = (async () => {
    try {
      const origin =
        typeof window !== "undefined"
          ? window.location.origin
          : "http://127.0.0.1:5179";
      await TrezorConnect.init({
        // Connect 10: Suite hosts core; desktop WS preferred when available.
        coreMode: "auto",
        manifest: {
          appName,
          appUrl: origin,
          email: "pulse-sandbox@localhost",
        },
      });
      if (epoch !== initEpoch) {
        throw new Error("Connect session reset during initialization");
      }
      initDone = true;
    } catch (e) {
      if (epoch !== initEpoch) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      if (/already\s*initialized/i.test(msg)) {
        initDone = true;
        return;
      }
      initPromise = null;
      throw e;
    }
  })();
  initPromise = pending;

  return pending;
}

export type SuiteWarmResult =
  | { ok: true; channel: "desktop" | "web-or-missing" }
  | { ok: false; error: string };

/** Init Connect + report which Suite channel we hit. */
export async function warmSuiteModule(): Promise<SuiteWarmResult> {
  try {
    const desktop = await probeSuiteDesktop();
    await ensureSuiteConnect();
    return {
      ok: true,
      channel: desktop === "ok" ? "desktop" : "web-or-missing",
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

/** Suite Ethereum account path. */
export function ethAddressPath(accountIndex = 0): string {
  const i = Number.isFinite(accountIndex)
    ? Math.max(0, Math.floor(accountIndex))
    : 0;
  return `m/44'/60'/0'/0/${i}`;
}

export type ExportAddressResult =
  | {
      ok: true;
      address: string;
      derivationPath: string;
      derivationIndex: number;
    }
  | { ok: false; error: string };

/**
 * Call from a click. Prefer Suite tile Init first so getAddress keeps user-gesture
 * (Suite window.open needs activation).
 * Default showOnTrezor false (signing is the confirm-on-device path); desk can opt in.
 *
 * Suite allowlist: Connect manifest email is `pulse-sandbox@localhost` and appUrl is
 * the desk origin — operators must allow that app in Trezor Suite when prompted.
 */
export async function exportAddressFromGesture(
  accountIndex = 0,
  opts?: { showOnTrezor?: boolean },
): Promise<ExportAddressResult> {
  const derivationIndex = Number.isFinite(accountIndex)
    ? Math.max(0, Math.floor(accountIndex))
    : 0;
  const derivationPath = ethAddressPath(derivationIndex);
  const showOnTrezor = Boolean(opts?.showOnTrezor);

  try {
    if (!initDone) {
      await ensureSuiteConnect();
    }
    const getAddr = TrezorConnect.ethereumGetAddress;
    if (!getAddr) {
      return { ok: false, error: "ethereumGetAddress missing on Connect" };
    }
    const res = (await getAddr({
      path: derivationPath,
      showOnTrezor,
    })) as {
      success?: boolean;
      payload?: { address?: string; error?: string; code?: string };
    };

    if (!res.success) {
      const err =
        res.payload?.error ||
        res.payload?.code ||
        "Trezor address export failed";
      return { ok: false, error: String(err) };
    }
    const address = res.payload?.address?.trim();
    if (!address || !isAddress(address, { strict: false })) {
      return { ok: false, error: "Trezor returned no valid address" };
    }
    return { ok: true, address, derivationPath, derivationIndex };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export { TrezorConnect };
