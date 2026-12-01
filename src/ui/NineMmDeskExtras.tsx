import { NINE_MM_DESK_LINKS } from "../modules/nineMmLinks";
import { NineMmV3LpFold } from "./NineMmV3LpFold";
import { NineMmV3PositionsFold } from "./NineMmV3PositionsFold";

function open(href: string) {
  window.open(href, "_blank", "noopener,noreferrer");
}

/** hours-004 — swap is the desk face; LP/limits stay folded until needed. */
export function NineMmDeskExtras() {
  return (
    <div className="nine-mm-extras nodrag">
      <details className="nodrag">
        <summary>LP / limits · off face until swap is real</summary>
        <div className="hint law">
          Quote + exact-in clear-sign stay above. LP and PulseLimit live here.
        </div>
        <NineMmV3LpFold />
        <NineMmV3PositionsFold />
        <details>
          <summary>External · PulseLimit</summary>
          <div className="hint law">Range chart · advanced LP on 9mm.pro</div>
          <div className="nine-mm-extras-grid">
            {NINE_MM_DESK_LINKS.filter((l) => l.id !== "swap").map((l) => (
              <button
                key={l.id}
                type="button"
                title={l.hint}
                onClick={() => open(l.href)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </details>
      </details>
    </div>
  );
}