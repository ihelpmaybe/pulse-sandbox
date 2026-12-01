import type { FeeHopRole } from '../fees/types';
import type { CorridorDraft, HopDraft } from '../modules/route-opt';

const ROLES: FeeHopRole[] = ['onramp', 'bridge', 'dex', 'gas', 'other'];

export function RouteOptCorridorEditor({
  title,
  draft,
  onChange,
  hopCount,
  liveHint,
}: {
  title: string;
  draft: CorridorDraft;
  onChange: (next: CorridorDraft) => void;
  hopCount?: number;
  liveHint?: string | null;
}) {
  const updateHop = (index: number, patch: Partial<HopDraft>) => {
    const hops = draft.hops.map((h, i) => (i === index ? { ...h, ...patch } : h));
    onChange({ ...draft, hops });
  };

  return (
    <div
      className="route-corridor-card"
      style={{
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 6,
        padding: 8,
        minWidth: 0,
      }}
    >
      <label className="amount-label" style={{ display: 'block', marginBottom: 6 }}>
        {title}
        <input
          value={draft.label}
          onChange={(e) => onChange({ ...draft, label: e.target.value })}
          placeholder="Corridor name"
        />
      </label>
      {hopCount !== undefined ? (
        <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 4 }}>
          {hopCount} hop(s) from desk
          {liveHint ? ` · ${liveHint}` : ''}
        </div>
      ) : (
        <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 4 }}>Hops (one pct leg each)</div>
      )}
      {hopCount === undefined
        ? draft.hops.map((hop, i) => (
            <div
              key={hop.hopId}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 72px',
                gap: 4,
                marginBottom: 4,
                alignItems: 'end',
              }}
            >
              <label style={{ fontSize: 11 }}>
                Label
                <input
                  value={hop.label}
                  onChange={(e) => updateHop(i, { label: e.target.value })}
                />
              </label>
              <label style={{ fontSize: 11 }}>
                bps
                <input
                  type="number"
                  min={0}
                  value={hop.bps}
                  onChange={(e) => updateHop(i, { bps: Number(e.target.value) || 0 })}
                />
              </label>
              <label style={{ fontSize: 11, gridColumn: '1 / -1' }}>
                Role
                <select
                  value={hop.role}
                  onChange={(e) => updateHop(i, { role: e.target.value as FeeHopRole })}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ))
        : null}
    </div>
  );
}
