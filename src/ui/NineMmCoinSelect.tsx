import type { CoinDef } from "../modules/coins";

export function NineMmCoinSelect({
  coins,
  value,
  excludeId,
  onChange,
}: {
  coins: CoinDef[];
  value: string;
  excludeId?: string;
  onChange: (id: string) => void;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {coins
        .filter((c) => c.id !== excludeId)
        .map((c) => (
          <option key={c.id} value={c.id}>
            {c.symbol}
          </option>
        ))}
    </select>
  );
}