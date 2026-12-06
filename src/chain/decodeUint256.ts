/** A single ABI uint256 return value occupies exactly one 32-byte word. */
export function decodeUint256(data: unknown): bigint | null {
  if (typeof data !== "string" || !/^0x[0-9a-f]{64}$/i.test(data)) return null;
  return BigInt(data);
}
