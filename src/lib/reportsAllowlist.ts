/** MD/JSON report writes must stay under this dir (E4 · G2). */
export const REPORTS_DIR = "reports" as const;

export function reportsPathAllowed(relativePath: string): boolean {
  const norm = relativePath.replace(/\\/g, "/").replace(/^\.\//, "");
  if (norm.includes("..")) return false;
  return norm === REPORTS_DIR || norm.startsWith(`${REPORTS_DIR}/`);
}