import type { Node } from "@xyflow/react";
import { collectInboundQuoteCompare } from "../fees/inboundQuoteCompare";
import { localAggregateDesk } from "./localAgg";
import {
  scoreCoastRoundTrip,
  scoreUserRoundTrip,
  USER_RT_MULTIPLE,
  USER_RT_NOTIONAL_USD,
} from "./userRoundTrip";
import type { DeskOptSuggestion } from "./deskFeeTallyTypes";
import {
  bridgeInModuleIds,
  filterSafeApplyIds,
  hasId,
  hasProveX,
  hasType,
  provexNeedsRailPick,
  suggestExitLeg,
} from "./deskFeeTallyHelpers";

/**
 * Suggest opt — solve the average-user round trip (leaner entry first).
 */
export function suggestDeskOpt(nodes: Node[]): DeskOptSuggestion {
  const inbound = collectInboundQuoteCompare(nodes);
  const best = inbound.rows.find((r) => r.isBest) ?? inbound.rows[0];
  if (best && inbound.rows.length >= 2) {
    const others = inbound.rows
      .filter((r) => r.venue !== best.venue)
      .map((r) => r.venue)
      .slice(0, 2);
    return {
      line: `stamps · ${best.venue} nets most${others.length ? ` vs ${others.join(" / ")}` : ""}`,
      title: inbound.hint ?? best.detail,
    };
  }

  const current = scoreUserRoundTrip(nodes);
  const coast = scoreCoastRoundTrip();
  const coinbase = hasId(nodes, "onramp-coinbase");
  const coastOn =
    hasId(nodes, "entry-0xcoast") || hasType(nodes, "coast");
  const bridge = hasType(nodes, "bridge");
  const provexOn = hasProveX(nodes);

  if (current.entry === "empty") {
    return {
      line: `map your buy path · we score $${USER_RT_NOTIONAL_USD}→${USER_RT_MULTIPLE}× fees`,
      title:
        "Average walk: bank → Coinbase → withdraw ETH → OmniBridge → PulseX (bridged→PLS) → later sell/bridge/CEX. Or Coast/ProveX for no-CEX. Start Coinbase + Bridge + PulseX.",
      addModuleIds: [
        "onramp-coinbase",
        "pulse-bridge",
        "trade-pulsex",
        "trade-piteas",
        "trade-9mm",
      ],
      applyLabel: "Add CEX path",
    };
  }

  if ((coinbase && bridge && !coastOn) || current.entry === "coinbase+bridge") {
    const save = coast.keepUsd - current.keepUsd;
    if (save > 1) {
      return {
        line: `try Coast · keep ~$${coast.keepUsd.toFixed(0)} vs ~$${current.keepUsd.toFixed(0)} (save ~$${save.toFixed(0)} on $${USER_RT_NOTIONAL_USD}→${USER_RT_MULTIPLE}×)`,
        title: [
          "Same round trip, leaner entry",
          "Coast ~1% on Pulse · skips Coinbase $ withdraw + ETH→Pulse bridge",
          `Current keep ~$${current.keepUsd.toFixed(2)} · Coast-shaped ~$${coast.keepUsd.toFixed(2)}`,
          "Exit bridge + CEX sell still apply if cashing out",
          "Venmo/Zelle/Cash App → use ProveX (next Suggest), not Peer alone",
        ].join("\n"),
        addModuleIds: ["entry-0xcoast", "trade-pulsex", "trade-piteas", "trade-9mm"],
        applyLabel: "Add Coast + DEX set",
      };
    }
  }

  if (coinbase && coastOn) {
    const dexIds = ["trade-pulsex", "trade-piteas", "trade-9mm"].filter((id) =>
      hasId(nodes, id),
    );
    const delta = Math.max(0, coast.keepUsd - current.keepUsd);
    const keepLine =
      delta > 1
        ? `Coast keeps ~$${delta.toFixed(0)} more on this $${USER_RT_NOTIONAL_USD}→${USER_RT_MULTIPLE}× sketch — drop Coinbase so the map matches.`
        : "Fee Map prefers Coast when both doors are present (no double-count).";
    return {
      line:
        delta > 1
          ? `both doors · Coast ~$${delta.toFixed(0)} more · drop Coinbase`
          : `both doors · strip scores Coast · drop Coinbase for a clean map`,
      title: [
        keepLine,
        "Drop Coinbase to clean the corridor, or Stamp DEX quotes.",
        current.face,
      ].join("\n"),
      removeModuleIds: ["onramp-coinbase"],
      focusModuleIds: dexIds.length ? dexIds : undefined,
      applyLabel: "Drop Coinbase",
    };
  }

  const bridgeIn = bridgeInModuleIds(nodes);
  if (coastOn && !coinbase && bridgeIn.length > 0) {
    const dexIds = ["trade-pulsex", "trade-piteas", "trade-9mm"].filter((id) =>
      hasId(nodes, id),
    );
    return {
      line: `Coast on Pulse · drop bridge-in (not needed for entry)`,
      title: [
        "Coast lands PLS on Pulse — inbound ETH→Pulse bridge is redundant.",
        "Drop bridge-in to clean the corridor. Exit bridge/cash-out hops can stay planned.",
        current.face,
      ].join("\n"),
      removeModuleIds: bridgeIn,
      focusModuleIds: dexIds.length ? dexIds : undefined,
      applyLabel: "Drop bridge-in",
    };
  }

  /* Entry OK-ish → local DEX/aggregator rank */
  const agg = localAggregateDesk(nodes);

  /* Coast path: DEX modules before ProveX — stamp quotes is the money step */
  if (coastOn && !coinbase && agg.onDesk.length === 0) {
    return {
      line: `add DEX set · then Stamp — Coast path quotes before more doors`,
      title: [
        "Coast is on the map — drop PulseX / Piteas / 9mm next and Stamp all.",
        "ProveX is a different buy door (Venmo/Zelle) — not the next step after Coast.",
        current.face,
      ].join("\n"),
      addModuleIds: filterSafeApplyIds([
        "trade-pulsex",
        "trade-piteas",
        "trade-9mm",
      ]),
      applyLabel: "Add DEX set",
    };
  }

  /* ProveX as alternate entry only when no Coast/CEX yet (and no DEX waiting) */
  if (
    !provexOn &&
    !coinbase &&
    !coastOn &&
    current.entry === "other" &&
    agg.onDesk.length === 0
  ) {
    return {
      line: `add ProveX · Venmo/Zelle/Cash App/Revolut rails · 2% protocol → Pulse USDC`,
      title: [
        "ProveX entry doors (all on one module): Zelle · Venmo · Cash App · Revolut · Wise · Monzo · Mercado",
        "Uniform 2% buyer protocol fee · PLS gas ×2 · Peer ≠ ProveX (Peer still needs a Pulse hop)",
        "Pick a rail chip on the ProveX node · Fee strip labels that rail",
        current.face,
      ].join("\n"),
      addModuleIds: filterSafeApplyIds([
        "bridge-provex",
        "trade-pulsex",
        "trade-piteas",
        "trade-9mm",
      ]),
      applyLabel: "Add ProveX + DEX",
    };
  }

  const capitalWant = [
    "bridge-provex",
    "entry-liberty",
    "entry-gibs",
    "entry-peer",
    "entry-pulseln",
    "entry-umbra",
    "entry-changenow",
    "entry-rubic",
  ];
  const capitalMissing = filterSafeApplyIds(
    capitalWant.filter((id) => !hasId(nodes, id)),
  );
  const atlasMissing = !hasId(nodes, "ecosystem-atlas");

  /** After preferred entry is clean — atlas/capital before terminal “done”. */
  const suggestAtlasOrCapital = (): DeskOptSuggestion | null => {
    if (atlasMissing) {
      return {
        line: "open Ecosystem atlas · every door + fee on one grid",
        title: [
          "Literal map of the Pulse ecosystem — confirmed, reported, dead.",
          "Add modules/doors from the atlas without leaving the desk.",
          "Strip still scores the preferred entry only (Coast / ProveX / CEX) — exotic doors are map inventory until you switch path.",
          current.face,
        ].join("\n"),
        addModuleIds: ["ecosystem-atlas"],
        applyLabel: "Add atlas",
      };
    }
    if (capitalMissing.length >= 2) {
      return {
        line: `add ${capitalMissing.length} capital doors · map inventory (strip keeps preferred entry)`,
        title: [
          "Confirmed/reported capital doors not yet on the map.",
          "They land as doors/fee packs — Fee strip still scores one preferred entry (Coast/ProveX/CEX), not every exotic stacked.",
          "Dead/unverified never auto-Apply.",
          capitalMissing.join(", "),
          current.face,
        ].join("\n"),
        addModuleIds: capitalMissing,
        applyLabel: "Add capital set",
      };
    }
    return null;
  };

  if (agg.best && agg.best.vs.length > 0) {
    const exit = suggestExitLeg(nodes);
    if (exit) return exit;
    const next = suggestAtlasOrCapital();
    if (next) return next;
    return {
      line: `local agg · swap via ${agg.best.label} (beats ${agg.best.vs.join(", ")})`,
      title: [
        agg.hint,
        "Desk ranks PulseX / Piteas / 9mm stamps — no new on-chain router",
        current.face,
      ].join("\n"),
    };
  }
  if (agg.onDesk.length > 0 && (!agg.best || agg.best.vs.length === 0)) {
    const focus = agg.onDesk.map((d) => `trade-${d.id}`);
    const needRail = provexOn && provexNeedsRailPick(nodes);
    const stampLine = agg.best
      ? `stamp another DEX vs ${agg.best.label} · local agg needs a compare`
      : `Stamp all · PulseX / Piteas / 9mm · local agg picks best out`;
    return {
      line: needRail ? `pick rail chip · then Stamp` : stampLine,
      title: [
        needRail
          ? "ProveX on map — pick a rail chip (Zelle/Venmo/…) so Fee strip shows ProveX · rail, then Stamp DEX"
          : "Billion routes out there — we don't invent another aggregator",
        "Stamp-all fires Quote on each trade module in parallel — desk ranks locally",
        agg.hint,
        current.face,
      ].join("\n"),
      focusModuleIds: focus,
      stampQuotes: true,
      applyLabel: needRail ? "Stamp after rail" : "Stamp DEX quotes",
    };
  }
  if (agg.missing.length > 0 || !agg.best) {
    const miss = agg.missing.length
      ? agg.missing
      : [
          { id: "piteas" as const, label: "Piteas" },
          { id: "9mm" as const, label: "9mm" },
          { id: "pulsex" as const, label: "PulseX" },
        ];
    const add = miss
      .map((m) => m.label)
      .slice(0, 3)
      .join(" + ");
    const ids = miss.map((m) => `trade-${m.id}`);
    if (!hasId(nodes, "trade-pulsex") && !ids.includes("trade-pulsex")) {
      ids.unshift("trade-pulsex");
    }
    return {
      line: `add ${add} · quote each · local agg picks best swap`,
      title: [
        "Billion routes out there — we don't invent another aggregator",
        "Drop Piteas (agg) + PulseX + 9mm, stamp quotes, desk picks the winner",
        agg.hint,
        current.face,
      ].join("\n"),
      addModuleIds: filterSafeApplyIds([...new Set(ids)]),
      applyLabel: "Add DEX / agg set",
    };
  }

  const atlasCap = suggestAtlasOrCapital();
  if (atlasCap) return atlasCap;

  return {
    line: `${current.face} · ${agg.hint}`,
    title: current.title,
  };
}

/** Sticky next-step suggestion right after Apply lands modules. */
export function suggestionAfterApply(
  addedIds: string[],
  /** Desk nodes at Apply time (bridge/Coinbase still present before React refresh). */
  nodesAtApply?: Node[],
): DeskOptSuggestion | null {
  if (
    nodesAtApply &&
    addedIds.includes("entry-0xcoast") &&
    hasId(nodesAtApply, "onramp-coinbase")
  ) {
    const dexIds = ["trade-pulsex", "trade-piteas", "trade-9mm"].filter((id) =>
      hasId(nodesAtApply, id) || addedIds.includes(id),
    );
    return {
      line: `both doors · strip scores Coast · drop Coinbase for a clean map`,
      title: [
        "Coast landed. Fee Map prefers Coast — drop Coinbase next.",
        "Then drop bridge-in if it remains.",
      ].join("\n"),
      removeModuleIds: ["onramp-coinbase"],
      focusModuleIds: dexIds.length ? dexIds : undefined,
      applyLabel: "Drop Coinbase",
    };
  }
  const bridgeIn =
    nodesAtApply && !hasId(nodesAtApply, "onramp-coinbase")
      ? bridgeInModuleIds(nodesAtApply)
      : [];
  if (addedIds.includes("entry-0xcoast") && bridgeIn.length > 0) {
    return {
      line: "next · drop bridge-in (Coast on Pulse) then stamp DEX",
      title:
        "Coast landed. Drop inbound bridge, then Stamp DEX quotes for local agg.",
      removeModuleIds: bridgeIn,
      applyLabel: "Drop bridge-in",
    };
  }
  const trades = addedIds.filter((id) => id.startsWith("trade-"));
  if (trades.length > 0) {
    return {
      line: "next · Stamp all DEX — local agg picks the winner",
      title:
        "Modules landed. Stamp PulseX / Piteas / 9mm quotes so the strip can rank them.",
      focusModuleIds: trades,
      stampQuotes: true,
      applyLabel: "Stamp DEX quotes",
    };
  }
  if (addedIds.includes("entry-0xcoast")) {
    return {
      line: "next · Stamp DEX set (or Suggest opt again)",
      title: "Coast on map — stamp swaps next for local agg.",
      focusModuleIds: ["trade-pulsex", "trade-piteas", "trade-9mm"],
      stampQuotes: true,
      applyLabel: "Stamp DEX quotes",
    };
  }
  return null;
}