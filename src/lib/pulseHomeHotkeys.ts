/** Skip tape page shortcuts while typing or when the soft keyboard is up. */
export function tapeHotkeyBlocked(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return true;
  const fromTarget = e.target;
  if (fromTarget instanceof HTMLElement && fromTarget.closest("input, textarea, select, [contenteditable='true']")) {
    return true;
  }
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    if (active.isContentEditable) return true;
    const tag = active.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  }
  const vv = window.visualViewport;
  if (vv && window.innerHeight - vv.height > 100) return true;
  return false;
}