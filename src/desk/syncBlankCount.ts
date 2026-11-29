export function syncBlankCountFromNodes(
  nodes: { id: string }[],
  blankCount: { current: number },
) {
  let max = 0;
  for (const n of nodes) {
    const m = /^blank-(\d+)$/.exec(n.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  blankCount.current = max;
}