/** Local research worker face — read-only tables via loopback thin client. */

export const RESEARCH_MODULE = {
  id: "research",
  type: "research" as const,
  label: "Research",
  law: "loopback worker · read-only tables · never signs",
} as const;

export type ResearchNodeData = {
  label: string;
  law: string;
};
