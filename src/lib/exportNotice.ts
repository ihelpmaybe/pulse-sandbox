export const EXPORT_NOTICE = "Pulse Sandbox provides tools and data. This export is not investment advice.";

export function deskExportInfo() {
  return { source: "Pulse Sandbox desk", exportedAt: new Date().toISOString(), notice: EXPORT_NOTICE };
}
