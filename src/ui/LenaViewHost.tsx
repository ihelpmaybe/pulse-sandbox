import type { ReactNode } from "react";

export function LenaViewHost({ children }: { children?: ReactNode }) {
  return (
    <details className="nodrag">
      <summary>Lena View</summary>
      <section aria-label="Lena View chart">
        {children ?? <p className="hint">No chart feed connected.</p>}
      </section>
    </details>
  );
}
