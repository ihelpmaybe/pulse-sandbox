/** What the Hedron / Icosa / HSI Watch desk actually does. Watch rows do not sign. */

const WATCH = [
  ["See your HSIs", "Paste a public address. Read only — no wallet connect."],
  ["Keep HEX or sell to Icosa", "Compare the HEX locked in the stake with the ICSA Icosa would pay."],
  ["Buy an HSI or buy HEX", "Compare the auction bid with the HEX inside. A large gap means cheap locked HEX."],
  ["Flip the HSI into ICSA", "Compare that same bid with the Icosa payout. A tiny gap means do not cash out."],
  ["Borrow HDRN or not", "If HDRN is mid or cheap vs HEX, do not mint a loan just to sell it."],
] as const;

const HEDRON = [
  ["hexStakeStart", "Lock HEX inside a new HSI."],
  ["hexStakeEnd", "End that stake and take the HEX back."],
  ["Tokenize / detokenize", "Turn the HSI into an NFT, or back into a contract-held stake."],
  ["hsiTransfer", "Move the HSI to another address."],
  ["mintNative / mintInstanced", "Borrow HDRN against a native stake or an HSI."],
  ["claimNative / claimInstanced", "Take HDRN that has already minted."],
  ["loanPayment / loanPayoff", "Keep the loan current, or close it."],
  ["loanLiquidate / bid / exit", "Start an auction, bid HDRN, or leave after you win."],
  ["proofOfBenevolence", "Burn HDRN. This does not unwind the HEX stake."],
] as const;

const ICOSA = [
  ["icsaStakeStart / add / end", "One ICSA stake per wallet — start, add capital, or end. No stake index field."],
  ["hdrnStakeStart / add / end", "Same three steps for HDRN inside Icosa (also one stake face per wallet)."],
  ["Not Hedron HSIs", "Icosa does not tokenize HEX into HSIs. That lane is Hedron / HSI Watch."],
] as const;

const STILL = [
  ["Live dollars on this card", "Auction and price reads still run in HSI Watch. This desk signs; it does not crawl auctions yet."],
  ["Custom RPC", "HSI Watch tries your RPC first. This desk still uses its own Pulse RPC."],
  ["Hedron vs Icosa", "Hedron = HEX→HSI + HDRN loans. Icosa = stake ICSA/HDRN. Do not mix the checklists."],
] as const;

function Rows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <ul className="hint" style={{ margin: "0.25rem 0 0.5rem", paddingLeft: "1.1rem" }}>
      {rows.map(([name, does]) => (
        <li key={name}>
          <strong>{name}.</strong> {does}
        </li>
      ))}
    </ul>
  );
}

export function HsiDeskChecklist({ lane }: { lane: "hedron" | "icosa" }) {
  return (
    <details className="nodrag" open>
      <summary>Checklist · what to do</summary>
      <div className="hint law">Watch first. Sign only after the dollars say so.</div>
      <div className="hint">Watch</div>
      <Rows rows={WATCH} />
      {lane === "hedron" ? (
        <>
          <div className="hint">Hedron / HSI signs</div>
          <Rows rows={HEDRON} />
        </>
      ) : (
        <>
          <div className="hint">Icosa signs</div>
          <Rows rows={ICOSA} />
        </>
      )}
      <div className="hint">Still to wire</div>
      <Rows rows={STILL} />
    </details>
  );
}
