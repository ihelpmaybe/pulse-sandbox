/** Shared face copy for door-only ramps (no in-module quote). */

type Props = {
  /** Optional venue-specific kill / key reason */
  reason?: string;
};

export function DoorPackOnlyHint({ reason }: Props) {
  return (
    <div className="hint door-label">
      door pack only · deep-link · fee pack manual · not in-module
      {reason ? ` · ${reason}` : ""}
    </div>
  );
}
