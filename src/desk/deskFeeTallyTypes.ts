export type DeskFeeTally = {
  found: boolean;
  pathLine: string;
  totalBps: number | null;
  face: string;
  title: string;
  /** Always-on next step when path incomplete (no Suggest click needed). */
  nextHop: string | null;
};

export type DeskOptSuggestion = {
  line: string;
  title: string;
  /** Module ids to drop on the map when user hits Apply (shelf registry ids). */
  addModuleIds?: string[];
  /** Module ids to remove (e.g. drop Coinbase after Coast wins). */
  removeModuleIds?: string[];
  /** Fit/select these nodes (e.g. DEX set to stamp quotes). */
  focusModuleIds?: string[];
  /** Fire registered Quote runners on PulseX / Piteas / 9mm in parallel. */
  stampQuotes?: boolean;
  /** Short Apply button label. */
  applyLabel?: string;
};