export type DeskFeeTally = {
  found: boolean;
  pathLine: string;
  totalBps: number | null;
  face: string;
  title: string;
  /** Always-on next step when the path on the strip is still incomplete. */
  nextHop: string | null;
};