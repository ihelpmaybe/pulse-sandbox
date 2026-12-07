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
  const row = registry.find((entry) => entry.id === item.moduleId);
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
  if (
    item.moduleId?.startsWith("lend-") ||
    item.moduleId === "phux-vault" ||
    item.moduleId === "perp-phame"
  ) {
    return true;
  }
  if (!item.id.startsWith("plstart-")) return false;
  const blob = `${item.label} ${item.feeNote}`.toLowerCase();
  return /liquid|lend|phiat|powercity|phux|phame|vault|borrow|cdp|usdl/.test(blob);
}

type EarnReach = "live" | "door";

function earnReachBadge(item: EcosystemItem): EarnReach | null {
  if (!isEarnLendAtlasRow(item)) return null;
  if (item.wired === "deep") return "live";
  if (item.inApp === "door" || item.wired === "atlas" || item.wired === "entry") {
    return "door";
  }
  return null;
}

const GROUPS: Array<EcoGroup | "all"> = [
  "all",
  "fiat",
  "cex",
  "bridge",
  "swap",
  "dex",
  "p2p",
  "wallet",
  "tool",
  "dead",
];

const STATUSES: Array<EcoStatus | "all"> = [
  "all",
  "confirmed",
  "reported",
  "unverified",
  "dead",
];

export function EcosystemAtlasPanel({ onAddItem, onMapIds, registry }: Props) {
  const [group, setGroup] = useState<EcoGroup | "all" | "aggregators">("all");
  const [status, setStatus] = useState<EcoStatus | "all">("all");
  const [q, setQ] = useState("");
  const [searchNotes, setSearchNotes] = useState(false);
  const [capitalOnly, setCapitalOnly] = useState(false);
  const [earnLendOnly, setEarnLendOnly] = useState(false);
  const [earnLiveOnly, setEarnLiveOnly] = useState(false);
  const [reviewDoorsOnly, setReviewDoorsOnly] = useState(false);

  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return ECOSYSTEM_CATALOG.filter((e) => {
      const reviewedStatus = capitalReviewStatus(e, registry);
      if (reviewDoorsOnly && !canReviewDoorIntegration(e, reviewedStatus)) return false;
      if (earnLendOnly && !isEarnLendAtlasRow(e)) return false;
      if (earnLiveOnly && (reviewedStatus === "dead" || !isEarnLendAtlasRow(e) || e.wired !== "deep")) return false;
      if (group === "aggregators") {
        if (!e.aggregator) return false;
      } else if (group !== "all" && e.group !== group) return false;
      if (status !== "all" && reviewedStatus !== status) return false;
      if (capitalOnly && !isCapitalSuggestion(e, registry)) return false;
      if (!qq) return true;
      const labelHit = e.label.toLowerCase().includes(qq);
      const idHit = e.id.toLowerCase().includes(qq);
      if (labelHit || idHit) return true;
      /* feeNote secondary — only when Notes toggle on */
      if (searchNotes && e.feeNote.toLowerCase().includes(qq)) return true;
      return false;
    });
  }, [group, status, q, searchNotes, capitalOnly, earnLendOnly, earnLiveOnly, reviewDoorsOnly, registry]);

  const counts = useMemo(() => {
    const c = { confirmed: 0, reported: 0, unverified: 0, dead: 0, total: 0 };
    for (const e of ECOSYSTEM_CATALOG) {
      c.total += 1;
      c[capitalReviewStatus(e, registry)] += 1;
    }
    return c;
  }, [registry]);

  const toggleCapital = () => {
    setCapitalOnly(!capitalOnly);
    if (!capitalOnly) {
      setEarnLendOnly(false);
      setEarnLiveOnly(false);
      setStatus("all");
      setGroup("all");
    }
  };

  const showP2pShortcut = () => {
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
    setEarnLendOnly((on) => {
      const next = !on;
      if (next) {
        setEarnLiveOnly(false);
        setCapitalOnly(false);
        setGroup("all");
      }
      return next;
    });
  };

  const toggleEarnLive = () => {
    setEarnLiveOnly((on) => {
      const next = !on;
      if (next) {
        setEarnLendOnly(false);
        setCapitalOnly(false);
        setGroup("all");
        setStatus("confirmed");
      } else if (status === "confirmed") {
        setStatus("all");
      }
      return next;
    });
  };

  return (
    <div className="eco-atlas nodrag nowheel">
      <div className="eco-atlas-summary">
        {counts.total} mapped · {counts.confirmed} confirmed · {counts.reported}{" "}
        reported · {counts.unverified} unverified · {counts.dead} dead
        {rows.length !== counts.total ? ` · showing ${rows.length}` : ""}
      </div>
      <div className="eco-atlas-filters">
        <button
          type="button"
          className={group === "p2p" ? "primary" : undefined}
          onClick={showP2pShortcut}
          title="ProveX rails + Peer side-by-side"
        >
          P2P · ProveX/Peer
        </button>
        <input
          type="search"
          placeholder="Filter label / id…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Filter ecosystem"
        />
        <select
          value={group}
          onChange={(e) => setGroup(e.target.value as typeof group)}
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
            setStatus(e.target.value as EcoStatus | "all");
            if (e.target.value === "dead" || e.target.value === "unverified") {
              setCapitalOnly(false);
            }
            if (e.target.value === "dead") {
              setEarnLendOnly(false);
              setEarnLiveOnly(false);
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
          className={
            capitalOnly
              ? "eco-atlas-chip active"
              : "eco-atlas-chip"
          }
          aria-pressed={capitalOnly}
          title="Show confirmed and reported capital paths you can add to the desk"
          onClick={toggleCapital}
        >
          Suggest capital paths
        </button>
        <button
          type="button"
          className={
            earnLendOnly ? "eco-atlas-chip active" : "eco-atlas-chip"
          }
          aria-pressed={earnLendOnly}
          title="Earn, lend, vault, CDP — live modules and doors"
          onClick={toggleEarnLend}
        >
          Earn / lend
        </button>
        <button
          type="button"
          className={
            earnLiveOnly ? "eco-atlas-chip active" : "eco-atlas-chip"
          }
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
            onChange={(e) => setSearchNotes(e.target.checked)}
          />
          Notes
        </label>
        <label className="eco-atlas-notes-toggle">
          <input
            type="checkbox"
            checked={reviewDoorsOnly}
            onChange={(e) => setReviewDoorsOnly(e.target.checked)}
          />
          Doors for integration review
        </label>
      </div>
      <div className="eco-atlas-grid">
        {rows.map((item) => {
          const reviewedStatus = capitalReviewStatus(item, registry);
          const dead = reviewedStatus === "dead";
          const reach = dead ? null : earnReachBadge(item);
          const deskId = atlasDeskModuleId(item);
          const liveModuleId =
            item.moduleId && item.moduleId !== deskId ? item.moduleId : undefined;
          const onMap =
            onMapIds.has(deskId) ||
            Boolean(liveModuleId && onMapIds.has(liveModuleId));
          /* ProveX·rail atlas rows re-select activeRailId on an existing module */
          const railReselect =
            onMap &&
            item.moduleId === "bridge-provex" &&
            item.id.startsWith("provex-rail-");
          const unverifiedBlock = reviewedStatus === "unverified";
          const disabled =
            dead ||
            unverifiedBlock ||
            (onMap && !railReselect);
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
                onClick={() => onAddItem(item)}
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
                {dead
                  ? "Avoid"
                  : unverifiedBlock
                    ? "Unverified"
                    : railReselect
                      ? "Select rail"
                      : onMap
                        ? "On map"
                        : item.wired === "deep" || item.wired === "entry"
                          ? "Add module"
                          : "Add door"}
              </button>
              <details>
                <summary>Details</summary>
                <p>
                  {item.group} · {item.inApp} · wired {item.wired}
                </p>
                {item.chainsIn?.length ? (
                  <p>in: {item.chainsIn.join(", ")}</p>
                ) : null}
                {item.url ? (
                  <p className="truncate" title={item.url}>
                    {item.url.replace(/^https:\/\//, "")}
                  </p>
                ) : null}
                {!dead && item.killIf ? <p className="warn">kill_if: {item.killIf}</p> : null}
              </details>
            </article>
          );
        })}
      </div>
    </div>
  );
}
