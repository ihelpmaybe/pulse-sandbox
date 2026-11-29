/** L8 Bridge / corridors — deep-link only. Zero custody. */

export type {
  BridgeFeePack,
  BridgeFeePackMap,
  OfficialBridgeDirection,
  OfficialBridgeFeePackMap,
} from "../fees/bridgePacks";
export {
  DEFAULT_BRIDGE_FEE_PACKS,
  OFFICIAL_BRIDGE_DIRECTION_LABELS,
  OFFICIAL_BRIDGE_FEE_PACKS,
  defaultBridgeFeePack,
  defaultOfficialBridgeFeePack,
  resetOfficialBridgeFeePack,
  resolveBridgeFeePack,
  resolveOfficialBridgeFeePack,
  patchBridgeFeePack,
} from "../fees/bridgePacks";

export type BridgeVenue = {
  id: "official";
  label: string;
  origin: string;
  role: string;
};

/** Official Pulse Bridge only — Liberty moved to shelf door `entry-liberty`. */
export const BRIDGE_VENUES: BridgeVenue[] = [
  {
    id: "official",
    label: "Pulse Bridge",
    origin: "https://bridge.pulsechain.com",
    role: "official ETH ↔ Pulse · OmniBridge",
  },
];

export const DEFAULT_BRIDGE_VENUE = BRIDGE_VENUES[0];

export const PULSE_BRIDGE = {
  id: "pulse-bridge",
  type: "bridge" as const,
  label: "Bridge",
  law: "ETH → Pulse (OmniBridge) · lands bridged assets · PulseX for PLS · fee pack + deep-link",
} as const;
