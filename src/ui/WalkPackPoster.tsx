/** Generic walk checklist grid — file/share packs, not only built-in CEX. */
import type { RouteWalkKind, RouteWalkStep } from "../modules/route-walk";
import { WALK_PACK_VERSION, type WalkPackV1 } from "../modules/walkPack";
import { formatAmt, formatUsd } from "../desk/portfolioBagCache";
import { lazy, Suspense, useState } from "react";
import { useOptionalDesk } from "../desk/DeskContext";
import { auditWalkPackViewOnly, checkWalkBag, walkPreviewAuditReport } from "../lib/walkPackAudit";
import { walkPackTrust } from "../modules/signedPackAllowlist";
import { downloadJson } from "../lib/downloadJsonExport";
import { LOCAL_RPC_URL } from "../modules/rpc-endpoints";
import { rpcProxyAllowed } from "../lib/rpcUrlPolicy";

const PackChartHost = lazy(() => import("./LenaViewHost").then(m => ({ default: m.LenaViewHost })));

const KIND_CLASS: Record<RouteWalkKind, string> = {
  door: "route-walk-step--door",
  wallet: "route-walk-step--wallet",
  bridge: "route-walk-step--bridge",
  dex: "route-walk-step--dex",
  play: "route-walk-step--play",
  stake: "route-walk-step--play",
  lend: "route-walk-step--play",
  chart: "route-walk-step--dex",
  data: "route-walk-step--wallet",
};

type Props = {
  children?: import("react").ReactNode;
  steps: readonly RouteWalkStep[];
  title?: string;
  summary?: string;
  packHash?: string;
  defaultOpen?: boolean;
};

export function WalkPackPoster({
  steps,
  children,
  title,
  summary,
  packHash,
  defaultOpen = false,
}: Props) {
  const head =
    summary ??
    (title ? `${title} · ${steps.length} steps` : `Walk · ${steps.length} steps`);
  return (
    <details className="route-walk-in-card nodrag nopan" open={defaultOpen || undefined}>
      <summary title={title}>{head}</summary>
      {packHash ? (
        <p className="walk-pack-hash" title="Content hash">
          pack {packHash.slice(0, 12)}…
        </p>
      ) : null}
      <ol className="route-walk-grid" aria-label={title ?? "Walk steps"}>
        {steps.map((step, i) => (
          <li
            key={step.id}
            className={`route-walk-chip ${KIND_CLASS[step.kind]}`}
          >
            <span className="route-walk-num">{i + 1}</span>
            <span className="route-walk-label">{step.label}</span>
            <span className="route-walk-detail">{step.detail}</span>
            {step.moduleId?.trim() && (
              <span className="route-walk-detail">Module <code>{step.moduleId}</code></span>
            )}
            {step.params && Object.entries(step.params).map(([name, value]) => (
              <span className="route-walk-detail" key={name}>
                {name} hint · {String(value)}
              </span>
            ))}
          </li>
        ))}
      </ol>
      {children}
    </details>
  );
}

type BagProps = { pack: WalkPackV1; children: import("react").ReactNode };

function BagSpotCheck({ pack, children }: BagProps) {
  const deskRpc = useOptionalDesk()?.pulseRpcUrl;
  const [source, setSource] = useState("pack");
  const [miniUrl, setMiniUrl] = useState(LOCAL_RPC_URL);
  const validation = rpcProxyAllowed(miniUrl.trim(), []);
  // Shared packs never auto-hammer one public RPC for every viewer (D0).
  const rpcUrl = deskRpc
    ?? (source === "mini" && validation.ok ? miniUrl.trim() : undefined);
  return <>
    {!deskRpc && <>
      <label>Balance source <select value={source} onChange={event => setSource(event.target.value)}>
        <option value="pack">Saved pack (no live RPC)</option>
        <option value="mini">My mini / pasted RPC</option>
      </select></label>
      <p className="hint">
        Shared views use your desk or mini RPC — not one public URL baked for every viewer.
      </p>
      {source === "mini" && <>
        <label>Mini RPC URL <input type="url" value={miniUrl} onChange={event => setMiniUrl(event.target.value)} /></label>
        {!validation.ok && <p role="status">{validation.error}</p>}
      </>}
    </>}
    <BagBalanceCheck key={rpcUrl ?? "pack"} pack={pack} rpcUrl={rpcUrl} deskRpcUrl={deskRpc}>
      {children}
    </BagBalanceCheck>
  </>;
}

function BagBalanceCheck({
  pack,
  children,
  rpcUrl,
  deskRpcUrl,
}: BagProps & { rpcUrl?: string; deskRpcUrl?: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [failed, setFailed] = useState(pack.audit?.status === "fail");
  if (!rpcUrl) return failed ? <p>Saved holdings withheld after a failed audit.</p> : children;
  const host = URL.canParse(rpcUrl) ? new URL(rpcUrl).host : "selected RPC";
  async function check(fullRefresh = false) {
    setBusy(true);
    setResult("");
    try {
      const audit = await checkWalkBag(pack, rpcUrl, fullRefresh, deskRpcUrl);
      if (audit.status !== "warn") setFailed(pack.audit?.status === "fail" || audit.status === "fail");
      const label = fullRefresh ? "Registered balance refresh" : `Sample ${audit.status}`;
      setResult(`${label} via ${host} · ${audit.notes}`);
    } catch {
      setResult("The RPC balance check was unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return <>
    <button type="button" disabled={busy} onClick={() => void check()}>
      Check up to 3 balances on PulseChain via {host}
    </button>
    <button type="button" disabled={busy} onClick={() => void check(true)}>
      Refresh all registered balances in this snapshot via {host}
    </button>
    <p role="status">{busy ? "Checking balances…" : result}</p>
    {failed ? <p>Saved holdings withheld after a failed audit.</p> : children}
  </>;
}

function WalkPackProvenanceFace({ pack }: { pack: WalkPackV1 }) {
  const author = pack.provenance.author?.trim() || pack.provenance.generator;
  const sha = pack.provenance.sha256;
  return (
    <dl className="walk-pack-provenance hint" aria-label="Walk pack provenance">
      <div><dt>Author</dt><dd>{author}</dd></div>
      <div><dt>Version</dt><dd>v{pack.v} · schema {WALK_PACK_VERSION}</dd></div>
      {sha ? (
        <div><dt>SHA-256</dt><dd title={sha}><code>{sha}</code></dd></div>
      ) : (
        <div><dt>SHA-256</dt><dd>Not stamped on this pack yet.</dd></div>
      )}
    </dl>
  );
}

export function WalkPackPosterFromV1({
  pack,
  defaultOpen,
  onExpandOnDesk,
}: {
  pack: WalkPackV1;
  defaultOpen?: boolean;
  onExpandOnDesk?: () => void | Promise<void>;
}) {
  const bag = pack.data?.bag;
  const table = pack.data?.table;
  const localAudit = auditWalkPackViewOnly(pack);
  const trust = walkPackTrust(pack);
  return (
    <WalkPackPoster
      steps={pack.walk.steps}
      title={pack.walk.title ?? pack.walk.id}
      packHash={pack.provenance.sha256}
      defaultOpen={defaultOpen}
    >
      <WalkPackProvenanceFace pack={pack} />
      {onExpandOnDesk && (
        <button type="button" onClick={() => void onExpandOnDesk()}>
          Expand on desk
        </button>
      )}
      <p>Desk preview · <strong>{localAudit.status}</strong> · {localAudit.notes}</p>
      <p className="hint" title="Optional later: signed pack allowlist">
        Pack trust · <strong>{trust.level}</strong> · {trust.detail}
      </p>
      <button type="button" onClick={() => void downloadJson(pack, "pulse-sandbox-walk.json", { sources: ["walk-pack"], packHash: pack.provenance.sha256 })}>
        Download walk pack JSON
      </button>
      <button type="button" onClick={() => void downloadJson(walkPreviewAuditReport(pack), "walk-preview-audit.json", { sources: ["walk-preview-audit"], packHash: pack.provenance.sha256 })}>
        Export preview audit JSON
      </button>
      {table && (localAudit.status === "fail" ? <p>Table withheld after failed audit.</p> : (
        <details>
          <summary>{table.title} · {table.rows.length} rows</summary>
          <table aria-label={table.title}>
            <thead><tr>{table.columns.map((column, index) => <th key={index} scope="col">{column}</th>)}</tr></thead>
            <tbody>{table.rows.map((row, index) => (
              <tr key={index}>{row.map((cell, col) => <td key={col}>{cell === null ? "—" : String(cell)}</td>)}</tr>
            ))}</tbody>
          </table>
        </details>
      ))}
      {pack.walk.steps.some(step => step.kind === "chart") && (
        localAudit.status === "fail" ? <p>Chart withheld after failed audit.</p>
        : pack.data?.chart ? <>
          <p>Pack chart · {pack.data.chart.symbol} · {pack.data.chart.interval} · {pack.data.chart.bars.length} bars</p>
          <Suspense fallback={<p>Loading chart preview…</p>}>
            <PackChartHost chart={pack.data.chart} />
          </Suspense>
        </> : <p>No chart bars supplied in this pack.</p>
      )}
      {pack.audit && <p>Publisher audit · <strong>{pack.audit.status}</strong>
        {pack.audit.notes && ` · ${pack.audit.notes}`}
      </p>}
      {bag && Array.isArray(bag.holdings) && (
        <details>
          <summary>Portfolio snapshot from file · {bag.holdings.length} holdings</summary>
          {typeof bag.at === "string" && <p>Recorded {bag.at}</p>}
          <BagSpotCheck key={JSON.stringify([bag, pack.audit, pack.provenance])} pack={pack}>
          <table aria-label="Holdings from pack">
            <thead><tr><th>Asset</th><th>Amount</th><th>Value (USD)</th></tr></thead>
            <tbody>
            {bag.holdings.map((holding, index) =>
              holding && typeof holding.symbol === "string" && Number.isFinite(holding.amount)
                ? <tr key={index}>
                    <th scope="row">{holding.symbol}</th>
                    <td>{formatAmt(holding.amount)}</td>
                    <td>{holding.priced === true ? formatUsd(holding.usd) : ""}</td>
                  </tr>
                : null,
            )}
            </tbody>
          </table>
          </BagSpotCheck>
        </details>
      )}
    </WalkPackPoster>
  );
}
