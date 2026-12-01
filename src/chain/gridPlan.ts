/** Local grid plan. Math only — nothing signs or broadcasts. */

export type GridRung = {
  side: "buy" | "sell";
  price: number;
  usd: number;
};

export function planGrid(
  mid: number,
  spacingPct: number,
  levels: number,
  budgetUsd: number,
): GridRung[] {
  if (!(mid > 0) || !(spacingPct > 0) || !(levels >= 1) || !(budgetUsd > 0)) {
    return [];
  }
  const step = spacingPct / 100;
  const buyUsd = budgetUsd / levels;
  const rows: GridRung[] = [];
  for (let i = 1; i <= levels; i++) {
    const buy = mid * (1 - step * i);
    if (!(buy > 0)) continue;
    const sell = buy * (1 + step);
    rows.push({ side: "buy", price: buy, usd: buyUsd });
    rows.push({ side: "sell", price: sell, usd: buyUsd * (sell / buy) });
  }
  return rows;
}
