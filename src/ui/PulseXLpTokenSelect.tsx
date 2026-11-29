import type { CoinDef } from "../modules/coins";

type Props = {
  tokens: CoinDef[];
  value: string;
  onChange: (id: string) => void;
};

export function PulseXLpTokenSelect({ tokens, value, onChange }: Props) {
  return (
    <select
      id="lp-pair-token"
      className="nodrag lp-token-select"
      aria-label="LP pair token vs PLS"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {tokens.map((c) => (
        <option key={c.id} value={c.id}>
          {c.symbol}
        </option>
      ))}
    </select>
  );
}