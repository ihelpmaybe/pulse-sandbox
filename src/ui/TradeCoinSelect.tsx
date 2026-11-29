import type { CoinDef } from "../modules/coins";

type Props = {
  coins: CoinDef[];
  value: string;
  excludeId?: string;
  onChange: (id: string) => void;
};

export function TradeCoinSelect({ coins, value, excludeId, onChange }: Props) {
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
