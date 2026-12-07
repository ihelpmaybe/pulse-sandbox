/**
 * Sticky nav shared by tape.html and bubbles.html — Desk/Tape resolution via deskNav.
 */
import { deskNavLinkProps, tapeNavLinkProps } from "../lib/deskNav";
import { PulseMark } from "./PulseMark";

type TapeSiblingNavProps = {
  page: "bubbles";
};

export function TapeSiblingNav({ page }: TapeSiblingNavProps) {
  return (
    <header className="ph-nav">
      <a className="ph-brand" href={tapeNavLinkProps().href}>
        <PulseMark size={34} />
        PulseChain
      </a>
      <nav className="ph-links" aria-label="Page">
        <a {...tapeNavLinkProps("markets")}>Tape</a>
        <a
          href="./bubbles.html"
          aria-current={page === "bubbles" ? "page" : undefined}
        >
          Bubbles
        </a>
        <a {...deskNavLinkProps()}>Desk</a>
      </nav>
    </header>
  );
}