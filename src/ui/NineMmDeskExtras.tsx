import { NINE_MM_DESK_LINKS } from "../modules/nineMmLinks";
import { NineMmV3LpFold } from "./NineMmV3LpFold";
import { NineMmV3PositionsFold } from "./NineMmV3PositionsFold";

function open(href: string) {
  window.open(href, "_blank", "noopener,noreferrer");
}

/** LP limits external + in-desk V3 NPM clear-sign. */
export function NineMmDeskExtras() {
  return (
    <div className="nine-mm-extras nodrag">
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
    </div>
  );
}