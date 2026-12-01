/** Brand mark — pulse hex with the EKG cut (tokens pack). */
export function PulseMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <img
      className={className}
      src="./tokens/pls.png"
      alt=""
      width={size}
      height={size}
      decoding="async"
    />
  );
}
