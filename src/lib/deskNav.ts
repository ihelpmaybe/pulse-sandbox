/**
 * Cross-page desk links — survives Vite `base: "./"` and GitHub Pages subpaths.
 */

/** Hosted demo on github.io (matches DeskAppShell public face). */
export function isPublicDemoHost(): boolean {
  return (
    typeof window !== "undefined" &&
    window.location.hostname.endsWith("github.io")
  );
}

/**
 * Href for the desk entry from tape / bubbles / sibling HTML pages.
 * Uses explicit index.html off the desk page so nested demo paths resolve.
 */
export function deskEntryHref(): string {
  if (typeof window === "undefined") {
    const base = import.meta.env.BASE_URL;
    return base.endsWith("/") ? `${base}index.html` : `${base}/index.html`;
  }
  const page = window.location.pathname.split("/").pop() ?? "";
  if (page === "" || page === "index.html") return "./";
  return "./index.html";
}

/** Sticky-nav Desk link — same resolution as hero CTAs. */
export function deskNavLinkProps(): { href: string; "data-desk-entry": true } {
  return { href: deskEntryHref(), "data-desk-entry": true };
}

/** Href for tape.html from desk / bubbles sibling pages. */
export function tapeEntryHref(hash = ""): string {
  const suffix = hash ? (hash.startsWith("#") ? hash : `#${hash}`) : "";
  if (typeof window === "undefined") {
    const base = import.meta.env.BASE_URL;
    const stem = base.endsWith("/") ? `${base}tape.html` : `${base}/tape.html`;
    return `${stem}${suffix}`;
  }
  const page = window.location.pathname.split("/").pop() ?? "";
  if (page === "tape.html" && !suffix) return "./tape.html";
  return `./tape.html${suffix}`;
}

/** Sticky-nav Tape / markets link — mobile keeps this beside Desk. */
export function tapeNavLinkProps(
  hash: "markets" | "" = "markets",
): { href: string; "data-tape-entry": true } {
  return {
    href: tapeEntryHref(hash ? `#${hash}` : ""),
    "data-tape-entry": true,
  };
}