import { PulseXFarmPanel } from "./PulseXFarmPanel";

export function PulseXLpFarmSection({
  defaultLpToken,
}: {
  defaultLpToken?: string | null;
}) {
  return <PulseXFarmPanel defaultLpToken={defaultLpToken} />;
}