import { useMemo, useState } from "react";
import type { ShelfModuleRow } from "../modules/registryTypes";
import { moduleAuditIssues } from "../modules/moduleAudit";
import {
  ECOSYSTEM_CATALOG,
  ECO_GROUP_LABELS,
  atlasDeskModuleId,
  canReviewDoorIntegration,
  capitalReviewStatus,
  isCapitalSuggestion,
  type EcoGroup,
  type EcoStatus,
  type EcosystemItem,
} from "../modules/ecosystemCatalog";

type Props = {
  registry: readonly ShelfModuleRow[];
  onAddItem: (item: EcosystemItem) => void;
  onMapIds: Set<string>;
};

function DoorPromotionChecklist({ item, registry }: {
  item: EcosystemItem;
  registry: readonly ShelfModuleRow[];
}) {
  const row = item.moduleId
    ? registry.find((entry) => entry.id === item.moduleId)
    : undefined;
  const issues = row ? moduleAuditIssues(row, registry) : [];
  return (
    <details>
      <summary>Review for desk integration</summary>
      <ul>
        <li>{row ? `Registered module · ${row.id}` : "Register the target desk module."}</li>
        <li>{row
          ? issues.length ? issues.join(" ") : "Registry audit passed."
          : "Run the registry audit after registration."}</li>
        <li>Verify the primary action works inside the desk and its reality badge matches the evidence.</li>
        <li>{!row || row.canSign
          ? "Verify every signing action opens clear-sign for review."
          : "Verify the panel keeps signing disabled."}</li>
        <li>Mark the catalog entry as deep after the panel passes review.</li>
      </ul>
    </details>
  );
}

function isEarnLendAtlasRow(item: EcosystemItem): boolean {
  if (item.id.startsWith("earn-") || item.id.startsWith("lend-")) return true;
  if (item.id === "dex-phux" || item.id === "perp-phame") return true;
  if (item.moduleId?.startsWith("lend-") || item.moduleId === "phux-vault" || item.moduleId === "perp-phame") {
    return true;
  }
  if (!item.id.startsWith("plstart-")) return false;
  const blob = `${item.label ?? ""} ${item.feeNote ?? ""}`.toLowerCase();
  return /liquid|lend|phiat|powercity|phux|phame|vault|borrow|cdp|usdl/.test(blob);
}

type EarnReach = "live" | "door";

function earnReachBadge(item: EcosystemItem): EarnReach | null {
  if (!isEarnLendAtlasRow(item)) return null;
  if (item.wired === "deep") return "live";
  if (item.inApp === "door" || item.wired === "atlas" || item.wired === "entry") return "door";
  return null;
}

const ATLAS_PAGE_SIZE = 36;
const GROUPS: Array<EcoGroup | "all"> = [
  "all", "fiat", "cex", "bridge", "swap", "dex", "p2p", "wallet", "tool", "dead",
];
const STATUSES: Array<EcoStatus | "all"> = ["all", "confirmed", "reported", "unverified", "dead"];

export function EcosystemAtlasPanel({ onAddItem, onMapIds, registry }: Props) {
  const [group, setGroup] = useState<EcoGroup | "all" | "aggregators">("all");
  const [status, setStatus] = useState<EcoStatus | "all">("all");
  const [q, setQ] = useState("");
  const [searchNotes, setSearchNotes] = useState(false);
  const [capitalOnly, setCapitalOnly] = useState(false);
  const [earnLendOnly, setEarnLendOnly] = useState(false);
  const [earnLiveOnly, setEarnLiveOnly] = useState(false);
  const [reviewDoorsOnly, setReviewDoorsOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(ATLAS_PAGE_SIZE);

  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const matched: Array<{ item: EcosystemItem; reviewedStatus: EcoStatus }> = [];
    for (const e of ECOSYSTEM_CATALOG) {
      const reviewedStatus = capitalReviewStatus(e, registry);
      if (reviewDoorsOnly && !canReviewDoorIntegration(e, reviewedStatus)) continue;
      if (earnLendOnly && !isEarnLendAtlasRow(e)) continue;
      if (earnLiveOnly && (reviewedStatus === "dead" || !isEarnLendAtlasRow(e) || e.wired !== "deep")) continue;
      if (group === "aggregators") {
        if (!e.aggregator) continue;
      } else if (group !== "all" && e.group !== group) continue;
      if (status !== "all" && reviewedStatus !== status) continue;
      if (capitalOnly && !isCapitalSuggestion(e, registry)) continue;
      if (qq) {
        const labelHit = (e.label ?? "").toLowerCase().includes(qq);
        const idHit = (e.id ?? "").toLowerCase().includes(qq);
        /* feeNote secondary — only when Notes toggle on */
        const noteHit = searchNotes && (e.feeNote ?? "").toLowerCase().includes(qq);
        if (!labelHit && !idHit && !noteHit) continue;
      }
      matched.push({ item: e, reviewedStatus });
    }
    return matched;
  }, [group, status, q, searchNotes, capitalOnly, earnLendOnly, earnLiveOnly, reviewDoorsOnly, registry]);

  const counts = useMemo(() => {
    const c = { confirmed: 0, reported: 0, unverified: 0, dead: 0, total: 0 };
    for (const e of ECOSYSTEM_CATALOG) {
      c.total += 1;
      const st = capitalReviewStatus(e, registry);
      if (st in c) c[st] += 1;
    }
    return c;
  }, [registry]);

  const visibleRows = rows.slice(0, visibleCount);
  const remaining = rows.length - visibleRows.length;

  const hasActiveFilters =
    group !== "all" || status !== "all" || q.trim().length > 0 ||
    searchNotes || capitalOnly || earnLendOnly || earnLiveOnly || reviewDoorsOnly;

  const p2pActive =
    group === "p2p" && status === "all" && !capitalOnly &&
    !earnLendOnly && !earnLiveOnly && !reviewDoorsOnly && !q.trim();

  const resetFilters = () => {
    setGroup("all");
    setStatus("all");
    setQ("");
    setSearchNotes(false);
    setCapitalOnly(false);
    setEarnLendOnly(false);
    setEarnLiveOnly(false);
    setReviewDoorsOnly(false);
    setVisibleCount(ATLAS_PAGE_SIZE);
  };

  const toggleCapital = () => {
    const next = !capitalOnly;
    setCapitalOnly(next);
    setVisibleCount(ATLAS_PAGE_SIZE);
    if (next) {
      setEarnLendOnly(false);
      setEarnLiveOnly(false);
      setStatus("all");
      setGroup("all");
    }
  };

  const showP2pShortcut = () => {
    setVisibleCount(ATLAS_PAGE_SIZE);
    if (p2pActive) {
      setGroup("all");
      return;
    }
    setReviewDoorsOnly(false);
    setCapitalOnly(false);
    setEarnLendOnly(false);
    setEarnLiveOnly(false);
    setStatus("all");
    setGroup("p2p");
    setQ("");
    setSearchNotes(false);
  };

  const toggleEarnLend = () => {
    const next = !earnLendOnly;
    setEarnLendOnly(next);
    setVisibleCount(ATLAS_PAGE_SIZE);
    if (next) {
      setEarnLiveOnly(false);
      setCapitalOnly(false);
      setGroup("all");
    }
  };

  const toggleEarnLive = () => {
    const next = !earnLiveOnly;
    setEarnLiveOnly(next);
    setVisibleCount(ATLAS_PAGE_SIZE);
    if (next) {
      setEarnLendOnly(false);
      setCapitalOnly(false);
      setReviewDoorsOnly(false);
      setGroup("all");
      setStatus("confirmed");
    } else if (status === "confirmed") {
      setStatus("all");
    }
  };

  return (
    <div className="eco-atlas nodrag nowheel">
      <div className="eco-atlas-summary" aria-live="polite">
        {counts.total} mapped · {counts.confirmed} confirmed · {counts.reported}{" "}
        reported · {counts.unverified} unverified · {counts.dead} dead
        {rows.length !== counts.total ? ` · showing ${rows.length}` : ""}
      </div>
      <div className="eco-atlas-filters">
        <button
          type="button"
          className={group === "p2p" ? "primary" : undefined}
          aria-pressed={p2pActive}
          onClick={showP2pShortcut}
          title="ProveX rails + Peer side-by-side"
        >
          P2P · ProveX/Peer
        </button>
        <input
          type="search"
          placeholder="Filter label / id…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setVisibleCount(ATLAS_PAGE_SIZE);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && q) {
              e.stopPropagation();
              setQ("");
              setVisibleCount(ATLAS_PAGE_SIZE);
            }
          }}
          aria-label="Filter ecosystem"
        />
        <select
          value={group}
          onChange={(e) => {
            setGroup(e.target.value as typeof group);
            setVisibleCount(ATLAS_PAGE_SIZE);
          }}
          aria-label="Group"
        >
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {g === "all" ? "All groups" : ECO_GROUP_LABELS[g]}
            </option>
          ))}
          <option value="aggregators">Aggregators</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            const nextStatus = e.target.value as EcoStatus | "all";
            setStatus(nextStatus);
            setVisibleCount(ATLAS_PAGE_SIZE);
            if (nextStatus === "dead" || nextStatus === "unverified") {
              setCapitalOnly(false);
            }
            if (nextStatus === "dead") {
              setEarnLendOnly(false);
              setEarnLiveOnly(false);
              setReviewDoorsOnly(false);
              setGroup("all");
              setQ("");
            }
          }}
          aria-label="Status"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === "all" ? "All status" : s}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={capitalOnly ? "eco-atlas-chip active" : "eco-atlas-chip"}
          aria-pressed={capitalOnly}
          title="Show confirmed and reported capital paths you can add to the desk"
          onClick={toggleCapital}
        >
          Suggest capital paths
        </button>
        <button
          type="button"
          className={earnLendOnly ? "eco-atlas-chip active" : "eco-atlas-chip"}
          aria-pressed={earnLendOnly}
          title="Earn, lend, vault, CDP — live modules and doors"
          onClick={toggleEarnLend}
        >
          Earn / lend
        </button>
        <button
          type="button"
          className={earnLiveOnly ? "eco-atlas-chip active" : "eco-atlas-chip"}
          aria-pressed={earnLiveOnly}
          title="Earn and lend catalog entries with an integrated desk module"
          onClick={toggleEarnLive}
        >
          Earn · integrated
        </button>
        <label className="eco-atlas-notes-toggle" title="Also match fee notes">
          <input
            type="checkbox"
            checked={searchNotes}
            onChange={(e) => {
              setSearchNotes(e.target.checked);
              setVisibleCount(ATLAS_PAGE_SIZE);
            }}
          />
          Notes
        </label>
        <label className="eco-atlas-notes-toggle">
          <input
            type="checkbox"
            checked={reviewDoorsOnly}
            onChange={(e) => {
              const checked = e.target.checked;
              setReviewDoorsOnly(checked);
              setVisibleCount(ATLAS_PAGE_SIZE);
              if (checked) {
                setEarnLiveOnly(false);
                if (status === "dead") setStatus("all");
              }
            }}
          />
          Doors for integration review
        </label>
        {hasActiveFilters && (
          <button
            type="button"
            className="eco-atlas-chip"
            onClick={resetFilters}
            title="Clear all search text and active filters"
          >
            Reset
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="eco-atlas-card" role="status">
          <p className="eco-atlas-fee">
            No ecosystem entries match the current filters.
            {q.trim() && !searchNotes
              ? " Try enabling Notes to search fee notes, or reset filters."
              : ""}
          </p>
          {hasActiveFilters && (
            <button type="button" className="eco-atlas-chip" onClick={resetFilters}>
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="eco-atlas-grid">
            {visibleRows.map(({ item, reviewedStatus }) => {
              const dead = reviewedStatus === "dead";
              const reach = dead ? null : earnReachBadge(item);
              const deskId = atlasDeskModuleId(item);
              const liveModuleId =
                item.moduleId && item.moduleId !== deskId ? item.moduleId : undefined;
              const onMap =
                onMapIds.has(deskId) || Boolean(liveModuleId && onMapIds.has(liveModuleId));
              /* ProveX·rail atlas rows re-select activeRailId on an existing module */
              const railReselect =
                onMap && item.moduleId === "bridge-provex" && item.id.startsWith("provex-rail-");
              const unverifiedBlock = reviewedStatus === "unverified";
              const disabled = dead || unverifiedBlock || (onMap && !railReselect);
              const buttonLabel = dead
                ? "Avoid"
                : unverifiedBlock
                  ? "Unverified"
                  : railReselect
                    ? "Select rail"
                    : onMap
                      ? "On map"
                      : item.wired === "deep" || item.wired === "entry"
                        ? "Add module"
                        : "Add door";
              return (
                <article
                  key={item.id}
                  className={`eco-atlas-card eco-status-${reviewedStatus}`}
                >
                  <header>
                    <strong>{item.label}</strong>
                    <span className="eco-atlas-pills">
                      {reach ? (
                        <span
                          className={`eco-reach-pill eco-reach-${reach}`}
                          title={
                            reach === "live"
                              ? "Wired deep — shelf module with on-chain face"
                              : "Door / atlas — site fallback, not live module"
                          }
                        >
                          {reach === "live" ? "integrated" : "door"}
                        </span>
                      ) : null}
                      <span className={`eco-status-pill eco-status-${reviewedStatus}`}>
                        {reviewedStatus}
                      </span>
                    </span>
                  </header>
                  {item.feeNote && <p className="eco-atlas-fee">Catalog fee note · {item.feeNote}</p>}
                  {dead && item.killIf && <p className="warn">{item.killIf}</p>}
                  {canReviewDoorIntegration(item, reviewedStatus) && (
                    <DoorPromotionChecklist item={item} registry={registry} />
                  )}
                  <button
                    type="button"
                    className="eco-atlas-add"
                    disabled={disabled}
                    aria-label={`${buttonLabel}: ${item.label}`}
                    onClick={() => { if (!disabled) onAddItem(item); }}
                    title={
                      dead
                        ? "Dead — not droppable"
                        : unverifiedBlock
                          ? "Unverified — map only, no drop"
                          : railReselect
                            ? "Select this rail on ProveX"
                            : onMap
                              ? "Already on map"
                              : "Add to desk"
                    }
                  >
                    {buttonLabel}
                  </button>
                  <details>
                    <summary>Details</summary>
                    <p>{item.group} · {item.inApp} · wired {item.wired}</p>
                    {item.chainsIn?.length ? <p>in: {item.chainsIn.join(", ")}</p> : null}
                    {item.url ? (
                      <p className="truncate" title={item.url}>
                        {item.url.replace(/^https?:\/\//, "")}
                      </p>
                    ) : null}
                    {!dead && item.killIf ? <p className="warn">kill_if: {item.killIf}</p> : null}
                  </details>
                </article>
              );
            })}
          </div>
          {remaining > 0 && (
            <div className="eco-atlas-filters">
              <span className="eco-atlas-summary">
                Showing {visibleRows.length} of {rows.length}
              </span>
              <button
                type="button"
                className="eco-atlas-chip nodrag"
                onClick={() => setVisibleCount((n) => n + ATLAS_PAGE_SIZE)}
              >
                Show {Math.min(ATLAS_PAGE_SIZE, remaining)} more
              </button>
              <button
                type="button"
                className="eco-atlas-chip nodrag"
                onClick={() => setVisibleCount(rows.length)}
              >
                Show all ({rows.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
