/** Lane F1 — versioned fee corridor schema (pure; no RPC). */
export const FEE_SCHEMA_VERSION = 2 as const;
/** Still readable by compute when present on stored corridors. */
export type FeeSchemaVersion = 1 | 2;

export type FeeLegKind = 'pct' | 'flat' | 'gas' | 'slippage';
export type FeeLegSource = 'manual' | 'quote' | 'estimate';
export type FeeHopRole =
  | 'onramp'
  | 'bridge'
  | 'dex'
  | 'lp'
  | 'privacy'
  | 'withdraw'
  | 'gas'
  | 'other';

/** ENTRY — fees before corridor hops (spread, deposit, on-ramp). */
export type CorridorEntry = {
  label?: string;
  legs: FeeLeg[];
};

/** EXIT — fees after corridor hops (withdraw, off-ramp). */
export type CorridorExit = {
  label?: string;
  legs: FeeLeg[];
};

export type FeeLeg = {
  id: string;
  label: string;
  kind: FeeLegKind;
  bps?: number;
  flatWei?: string;
  flatUsd?: number;
  note?: string;
  source: FeeLegSource;
};

/** Exact in/out from a desk quote — used when rank notional matches `amountInWei`. */
export type HopLiveStamp = {
  amountInWei: string;
  amountOutWei: string;
  at?: number;
  label?: string;
};

export type FeeHop = {
  id: string;
  label: string;
  role: FeeHopRole;
  legs: FeeLeg[];
  liveStamp?: HopLiveStamp | null;
};

export type Corridor = {
  id: string;
  label: string;
  hops: FeeHop[];
  /** Display / sanity for human amounts (not used for on-chain math). */
  amountInHuman?: string;
  amountInDecimals?: number;
  /**
   * Manual USD per 1 human base unit — converts `flatUsd` → wei for Recalc.
   * No oracle; default planning = 1 (stablecoin / USD-notional corridors).
   */
  planningPriceUsd?: number;
  /** When false, slippage legs are skipped in Recalc / rank (default on). */
  includeSlippageLegs?: boolean;
  /** Read-only gas planning from GasStrip / eth_gasPrice (wei string). */
  gasPlanningWei?: string;
  gasPlanningLabel?: string;
  gasPlanningAt?: number;
  schemaVersion?: FeeSchemaVersion;
  /** ENTRY phase legs applied before `hops`. */
  entry?: CorridorEntry;
  /** EXIT phase legs applied after `hops`. */
  exit?: CorridorExit;
  /** One-line operator note (export/import with corridor). */
  notes?: string;
};

/** Options for base-unit fee math (manual price → USD flats). */
export type ApplyLegsOpts = {
  priceUsd?: number;
  decimals?: number;
};

export type FeeLegOut = {
  legId: string;
  label: string;
  kind: FeeLegKind;
  costBaseApprox: bigint;
  /** Whether this leg reduced the running notional for the hop. */
  deductedFromNotional: boolean;
};

export type FeeHopOut = {
  hopId: string;
  label: string;
  costBaseApprox: bigint;
  legs: FeeLegOut[];
  notionalAfterHop: bigint;
};

export type CorridorComputeResult = {
  schemaVersion: FeeSchemaVersion;
  corridorId: string;
  hopsOut: FeeHopOut[];
  totalCostBaseApprox: bigint;
  amountOutApprox: bigint;
  warnings: string[];
};

export type ApplyLegsResult = {
  notionalAfter: bigint;
  totalCostBaseApprox: bigint;
  legs: FeeLegOut[];
  warnings: string[];
};

/** ENTRY → HOPS → EXIT → PROFIT aggregate (v2). */
export type ProfitComputeResult = {
  schemaVersion: typeof FEE_SCHEMA_VERSION;
  amountOutApprox: bigint;
  totalFeeBaseApprox: bigint;
  totalGasNote: string;
  profitUsdApprox?: number;
  warnings: string[];
  entryNotionalAfter?: bigint;
  hopsOut?: FeeHopOut[];
  exitNotionalAfter?: bigint;
};

export type ComputeProfitParams = {
  amountInBase: bigint;
  corridor: Corridor;
  /** Manual USD price at entry — no oracle. */
  entryPriceUsd?: number;
  /** Manual USD price at exit — no oracle. */
  exitPriceUsd?: number;
};