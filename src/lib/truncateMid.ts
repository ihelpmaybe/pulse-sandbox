/** Face-safe middle ellipsis when copy exceeds maxLen (default 24). */
export function truncateMid(text: string, maxLen = 24): string {
  const s = text.trim();
  if (s.length <= maxLen) return s;
  const head = Math.max(4, Math.floor((maxLen - 1) / 2));
  const tail = Math.max(4, maxLen - head - 1);
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
}