/** Local Suite / Bridge reachability via Vite proxy (`/trezor-suite`, `/trezor-bridge`). */

export type LocalProbeState = "checking" | "up" | "site" | "down" | "unknown";

export type LocalProbeResult = {
  state: LocalProbeState;
  status: number | null;
  note: string;
  /** Wall time when this probe finished. */
  checkedAt: number;
};

/** Map proxy/body noise to one short desk line — never dump raw JSON. */
export function plainProbeFailNote(
  role: "Suite" | "Bridge",
  status: number,
  body: string,
): string {
  const trimmed = body.trim();
  let err = "";
  try {
    const j = JSON.parse(trimmed) as { error?: unknown };
    if (typeof j?.error === "string") err = j.error.trim();
  } catch {
    /* not JSON */
  }
  const blob = `${err} ${trimmed}`;

  if (status === 404) {
    return role === "Bridge"
      ? "Bridge :21325/:21328 not listening"
      : "not listening";
  }
  if (status === 502 || status === 503 || status === 504) {
    if (/fetch failed|unreachable|ECONNREFUSED|ECONNRESET|timed?\s*out/i.test(blob)) {
      return role === "Bridge"
        ? "Bridge down — classic :21325 or node-bridge :21328"
        : "not running (:21335)";
    }
    return role === "Bridge"
      ? "Bridge unreachable via proxy"
      : "proxy could not reach local service";
  }
  if (err && err.length <= 48 && !err.startsWith("{")) {
    return role === "Bridge" ? `Bridge · ${err}` : err;
  }
  return role === "Bridge"
    ? `Bridge · HTTP ${status}`
    : `HTTP ${status}`;
}

function bridgeOkNote(body: string): string {
  try {
    const j = JSON.parse(body) as { flavor?: string; port?: number };
    if (j.flavor === "node-bridge") return "node-bridge :21328";
    if (j.flavor === "classic") return "classic :21325";
  } catch {
    /* plain classic HTML/text */
  }
  return "responding";
}

async function fetchProbe(
  path: string,
  role: "Suite" | "Bridge",
  ok: { state: "up" | "site"; note: string },
): Promise<LocalProbeResult> {
  const checkedAt = Date.now();
  try {
    const signal =
      typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(4000)
        : undefined;
    const r = await fetch(path, { method: "GET", ...(signal ? { signal } : {}) });
    if (r.ok) {
      let note = ok.note;
      if (role === "Bridge") {
        try {
          note = bridgeOkNote((await r.text()).trim());
        } catch {
          note = ok.note;
        }
      }
      return {
        state: ok.state,
        status: r.status,
        note,
        checkedAt,
      };
    }
    let snippet = "";
    try {
      snippet = (await r.text()).trim().slice(0, 120);
    } catch {
      snippet = "";
    }
    return {
      state: "down",
      status: r.status,
      note: plainProbeFailNote(role, r.status, snippet),
      checkedAt,
    };
  } catch (e) {
    const raw = e instanceof Error ? e.message : "unreachable";
    return {
      state: "unknown",
      status: null,
      note:
        role === "Bridge"
          ? `Bridge unreachable — ${raw}`
          : raw,
      checkedAt,
    };
  }
}

/**
 * Suite Desktop HTTP — proxy tries :21335/status first.
 * Success is **site up** only (/status ≠ Bridge+Connect path).
 */
export function probeSuiteHttp(): Promise<LocalProbeResult> {
  return fetchProbe("/trezor-suite", "Suite", {
    state: "site",
    note: "site up",
  });
}

/** Classic Bridge :21325 or node-bridge :21328 (Suite Desktop / user-env). */
export function probeBridgeHttp(): Promise<LocalProbeResult> {
  return fetchProbe("/trezor-bridge", "Bridge", {
    state: "up",
    note: "responding",
  });
}

export function probeStateLabel(
  role: "Suite" | "Bridge",
  probe: LocalProbeResult,
): string {
  if (probe.state === "checking") return `${role}: checking…`;
  if (probe.state === "site") return `${role}: site up`;
  if (probe.state === "up") return `${role}: up · ${probe.note}`;
  if (probe.state === "down") {
    return `${role}: down · ${probe.note}`;
  }
  return `${role}: unknown · ${probe.note}`;
}

/**
 * Card chrome: /status alone is never "up".
 * Full up = Bridge path + Connect ready; Suite HTTP alone → site.
 */
export function suiteCardFace(args: {
  suite: LocalProbeResult;
  bridge: LocalProbeResult;
  connect: "idle" | "warming" | "ready" | "error";
}): LocalProbeState {
  const { suite, bridge, connect } = args;
  if (suite.state === "checking" || bridge.state === "checking") {
    return "checking";
  }
  if (bridge.state === "up" && connect === "ready") {
    return "up";
  }
  if (suite.state === "site" || suite.state === "up") {
    return "site";
  }
  if (suite.state === "down" || bridge.state === "down") {
    return "down";
  }
  return "unknown";
}

/** True when Suite Desktop HTTP answered (site or legacy up). */
export function suiteHttpPresent(probe: LocalProbeResult): boolean {
  return probe.state === "site" || probe.state === "up";
}

/** Compact clock for last-ok face (local). */
export function formatProbeClock(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return new Date(ms).toISOString().slice(11, 19);
  }
}
