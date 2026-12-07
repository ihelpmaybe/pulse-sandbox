export type LivePullKind = "live" | "pack" | "mixed";

export type HopPullNote = {
  hopId: string;
  kind: LivePullKind;
  detail: string;
};

export type TradeDeskLastQuote = {
  amountInWei: string;
  amountOutWei: string;
  at: number;
  venueId?: "pulsex" | "piteas" | "9mm";
  router?: string;
};