/**
 * Treasure chest — Tabler Icons outline (MIT · Paweł Kuna).
 * https://tablericons.com/icon/treasure-chest/
 */
import type { SVGProps } from "react";

export function TreasureChestIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M4 19h16a1 1 0 0 0 1 -1v-9a4 4 0 0 0 -4 -4h-10a4 4 0 0 0 -4 4v9a1 1 0 0 0 1 1" />
      <path d="M3 11h18" />
      <path d="M16 5v14" />
      <path d="M8 5v14" />
      <path d="M12 11v2" />
    </svg>
  );
}
