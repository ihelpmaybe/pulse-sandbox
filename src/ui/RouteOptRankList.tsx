import type { CorridorComputeResult } from '../fees/types';

export function formatWei(n: bigint): string {
  if (n >= 1_000_000_000_000_000n) {
    const whole = n / 1_000_000_000_000_000_000n;
    const frac = (n % 1_000_000_000_000_000_000n) / 1_000_000_000_000_000n;
    return frac > 0n
      ? `${whole}.${frac.toString().padStart(3, '0').replace(/0+$/, '')}`
      : whole.toString();
  }
  return n.toString();
}

function HopBreakdownTable({
  hops,
}: {
  hops: CorridorComputeResult['hopsOut'];
}) {
  return (
    <table style={{ width: '100%', fontSize: 10, marginTop: 6, borderCollapse: 'collapse' }}>
      <thead>
        <tr style={{ opacity: 0.65 }}>
          <th style={{ textAlign: 'left', fontWeight: 500 }}>hop</th>
          <th style={{ textAlign: 'right', fontWeight: 500 }}>cost</th>
          <th style={{ textAlign: 'right', fontWeight: 500 }}>after</th>
        </tr>
      </thead>
      <tbody>
        {hops.map((h) => (
          <tr key={h.hopId}>
            <td>{h.label}</td>
            <td style={{ textAlign: 'right' }}>{formatWei(h.costBaseApprox)}</td>
            <td style={{ textAlign: 'right' }}>{formatWei(h.notionalAfterHop)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RouteOptResultCard({
  label,
  result,
  isWinner,
}: {
  label: string;
  result: CorridorComputeResult;
  isWinner: boolean;
}) {
  return (
    <div
      className={`route-opt-result-card${isWinner ? ' route-opt-result-card--winner' : ''}`}
    >
      <div style={{ fontWeight: 600, marginBottom: 4 }}>
        {label}
        {isWinner ? <span className="route-opt-winner-tag">winner</span> : null}
      </div>
      <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td style={{ opacity: 0.7 }}>amount in</td>
            <td style={{ textAlign: 'right' }}>—</td>
          </tr>
          <tr>
            <td style={{ opacity: 0.7 }}>amount out ≈</td>
            <td style={{ textAlign: 'right', fontWeight: 600 }}>
              {formatWei(result.amountOutApprox)}
            </td>
          </tr>
          <tr>
            <td style={{ opacity: 0.7 }}>total fees ≈</td>
            <td style={{ textAlign: 'right' }}>{formatWei(result.totalCostBaseApprox)}</td>
          </tr>
        </tbody>
      </table>
      <HopBreakdownTable hops={result.hopsOut} />
    </div>
  );
}

export function RouteOptRankList({
  amountIn,
  winnerId,
  usedLiveStamp,
  rows,
  freshQuotesOnDesk = false,
}: {
  amountIn: bigint;
  winnerId: string;
  usedLiveStamp: boolean;
  freshQuotesOnDesk?: boolean;
  rows: Array<{
    corridorId: string;
    label: string;
    result: CorridorComputeResult;
  }>;
}) {
  const winnerLabel =
    rows.find((r) => r.corridorId === winnerId)?.label ?? winnerId;
  return (
    <div style={{ marginTop: 8 }}>
      <div className="quote-out" style={{ marginBottom: 8 }}>
        Winner: {winnerLabel} · higher amountOutApprox @ {formatWei(amountIn)} in
        {usedLiveStamp ? ' · live stamp hop(s) used' : ''}
      </div>
      {!usedLiveStamp && freshQuotesOnDesk ? (
        <div className="hint" role="status" style={{ marginBottom: 8 }}>
          Desk has fresh quotes but rank used pack bps — Pull A/B again or set
          amountIn to match stamp wei
        </div>
      ) : null}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))',
          gap: 8,
        }}
      >
        {rows.map((row) => (
          <RouteOptResultCard
            key={row.corridorId}
            label={row.label}
            result={row.result}
            isWinner={winnerId === row.corridorId}
          />
        ))}
      </div>
      {rows.some((r) => r.result.warnings.length) ? (
        <div className="hint warn" style={{ marginTop: 6 }}>
          {rows
            .flatMap((r) => r.result.warnings)
            .slice(0, 4)
            .join(' · ')}
        </div>
      ) : null}
    </div>
  );
}
