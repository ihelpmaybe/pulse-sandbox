/** Liquid Loans vault clear-sign — BorrowerOperations on Action Kit. */
import { useCallback, useEffect, useRef, useState } from "react";
import { formatEther, formatUnits, parseEther, parseUnits, type Address } from "viem";
import {
  LL_CONTRACTS,
  LL_DEFAULT_MAX_FEE,
  prepareLlAddColl,
  prepareLlCloseVault,
  prepareLlOpenVault,
  prepareLlRepayUsdl,
  prepareLlWithdrawUsdl,
} from "../chain/liquidLoans";
import {
  fetchLlEntireDebtColl,
  fetchLlHintsForOp,
} from "../chain/liquidLoansHints";
import { useDesk } from "../desk/DeskContext";
import { useClearSignFlow } from "../lab/clearSignFlow";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { ClearSignTxSummary } from "./ClearSignTxSummary";
import { LiquidLoansRedeemFold } from "./LiquidLoansRedeemFold";
import { LiquidLoansStabilityFold } from "./LiquidLoansStabilityFold";
import { TxRiskStrip } from "./TxRiskStrip";

type Op = "open" | "add" | "draw" | "repay" | "close";

export function LiquidLoansPanel() {
  const flow = useClearSignFlow();
  const cancelFlow = flow.cancel;
  const { rpcUrl, address, chainId } = useDesk();
  const [op, setOp] = useState<Op>("open");
  const [collPls, setCollPls] = useState("1000000");
  const [usdl, setUsdl] = useState("2000");
  const [hintLine, setHintLine] = useState<string | null>(null);
  const [arming, setArming] = useState(false);
  const [vaultFace, setVaultFace] = useState<string | null>(null);
  const [vaultErr, setVaultErr] = useState<string | null>(null);
  const [vaultDebt, setVaultDebt] = useState<bigint | null>(null);

  const mountedRef = useRef(true);
  const armEpochRef = useRef(0);
  const prevRpcRef = useRef(rpcUrl);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      armEpochRef.current += 1;
    };
  }, []);

  useEffect(() => {
    armEpochRef.current += 1;
    setHintLine(null);
    setArming(false);
    if (prevRpcRef.current !== rpcUrl) {
      prevRpcRef.current = rpcUrl;
      cancelFlow();
    }
  }, [address, chainId, rpcUrl, cancelFlow]);

  useEffect(() => {
    setVaultFace(null);
    setVaultErr(null);
    setVaultDebt(null);
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return;
    }
    const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
    let cancel = false;
    void fetchLlEntireDebtColl(rpc, address as Address).then((r) => {
      if (cancel) return;
      if ("error" in r) {
        setVaultFace(null);
        setVaultDebt(null);
        setVaultErr(r.error);
        return;
      }
      setVaultErr(null);
      setVaultDebt(r.debt);
      const nicr =
        r.debt > 0n ? ((r.coll * 10n ** 20n) / r.debt).toString() : "—";
      const liqUsdlPerPls =
        r.coll > 0n
          ? formatUnits((r.debt * 110n * 10n ** 18n) / (r.coll * 100n), 18)
          : "—";
      setVaultFace(
        `Vault · ${formatEther(r.coll)} PLS coll · ${formatUnits(r.debt, 18)} USDL debt · NICR ${nicr} · liq ~${liqUsdlPerPls} USDL/PLS (MCR 110%)`,
      );
    }).catch(() => {
      if (!cancel) setVaultErr("Vault read failed. Check the desk RPC.");
    });
    return () => {
      cancel = true;
    };
  }, [address, rpcUrl]);

  const invalidateDraft = useCallback(() => {
    if (flow.phase === "signing") return;
    armEpochRef.current += 1;
    setArming(false);
    setHintLine(null);
    cancelFlow();
  }, [cancelFlow, flow.phase]);

  const arm = useCallback(async () => {
    if (flow.phase === "signing") return;
    flow.setError("");
    setHintLine(null);
    const epoch = ++armEpochRef.current;
    setArming(true);

    let upperHint: Address | undefined;
    let lowerHint: Address | undefined;

    try {
      if (op !== "close") {
        const rpc = rpcUrl.trim() || DEFAULT_RPC_URL;
        try {
          if (op === "open") {
            const collWei = parseEther(collPls.trim());
            const borrowWei = parseUnits(usdl.trim(), 18);
            const hres = await fetchLlHintsForOp(rpc, {
              op: "open",
              collWei,
              borrowWei,
            });
            if (!mountedRef.current || armEpochRef.current !== epoch) return;
            if (hres.ok) {
              upperHint = hres.hints.upperHint;
              lowerHint = hres.hints.lowerHint;
              setHintLine(
                `Would-be ratio · NICR ${hres.hints.nicr.toString()} · ${collPls} PLS in / ${usdl} USDL out`,
              );
            } else {
              setHintLine(`hints 0x0 · ${hres.error}`);
            }
          } else {
            if (!/^0x[a-fA-F0-9]{40}$/.test(address ?? "")) {
              flow.setError("Desk address required for vault hints");
              return;
            }
            const borrower = address as Address;
            if (op === "add") {
              const addCollWei = parseEther(collPls.trim());
              const hres = await fetchLlHintsForOp(rpc, {
                op: "add",
                borrower,
                addCollWei,
              });
              if (!mountedRef.current || armEpochRef.current !== epoch) return;
              if (hres.ok) {
                upperHint = hres.hints.upperHint;
                lowerHint = hres.hints.lowerHint;
                setHintLine(`SortedVaults hints (add coll)`);
              } else {
                setHintLine(`hints 0x0 · ${hres.error}`);
              }
            } else if (op === "draw") {
              const drawWei = parseUnits(usdl.trim(), 18);
              const hres = await fetchLlHintsForOp(rpc, {
                op: "draw",
                borrower,
                drawWei,
              });
              if (!mountedRef.current || armEpochRef.current !== epoch) return;
              if (hres.ok) {
                upperHint = hres.hints.upperHint;
                lowerHint = hres.hints.lowerHint;
                setHintLine(`SortedVaults hints (draw)`);
              } else {
                setHintLine(`hints 0x0 · ${hres.error}`);
              }
            } else {
              const repayWei = parseUnits(usdl.trim(), 18);
              const hres = await fetchLlHintsForOp(rpc, {
                op: "repay",
                borrower,
                repayWei,
              });
              if (!mountedRef.current || armEpochRef.current !== epoch) return;
              if (hres.ok) {
                upperHint = hres.hints.upperHint;
                lowerHint = hres.hints.lowerHint;
                setHintLine(`SortedVaults hints (repay)`);
              } else {
                setHintLine(`hints 0x0 · ${hres.error}`);
              }
            }
          }
        } catch {
          if (!mountedRef.current || armEpochRef.current !== epoch) return;
          setHintLine("hints 0x0 · parse/RPC failed");
        }
      }

      if (!mountedRef.current || armEpochRef.current !== epoch) return;

      let plan;
      if (op === "open") {
        plan = prepareLlOpenVault({
          collPls,
          borrowUsdl: usdl,
          upperHint,
          lowerHint,
        });
      } else if (op === "add") {
        plan = prepareLlAddColl({ collPls, upperHint, lowerHint });
      } else if (op === "draw") {
        plan = prepareLlWithdrawUsdl({
          amountUsdl: usdl,
          upperHint,
          lowerHint,
        });
      } else if (op === "repay") {
        let full = false;
        try {
          const repayWei = parseUnits(usdl.trim(), 18);
          full = vaultDebt != null && vaultDebt > 0n && repayWei >= vaultDebt;
        } catch {
          full = false;
        }
        plan = prepareLlRepayUsdl({
          amountUsdl: usdl,
          full,
          upperHint,
          lowerHint,
        });
      } else {
        plan = prepareLlCloseVault();
      }
      if (plan && "error" in plan) {
        flow.setError(plan.error);
        return;
      }
      flow.arm(plan);
    } catch (e) {
      if (!mountedRef.current || armEpochRef.current !== epoch) return;
      flow.setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (mountedRef.current && armEpochRef.current === epoch) {
        setArming(false);
      }
    }
  }, [address, collPls, flow, op, rpcUrl, usdl, vaultDebt]);

  const signing = flow.phase === "signing";

  return (
    <div className="liquid-loans nodrag">
      <div className="hint law">
        BorrowerOps {LL_CONTRACTS.borrowerOperations.slice(0, 8)}…
        {(op === "open" || op === "draw") &&
          ` · Borrowing fee cap ${formatUnits(LL_DEFAULT_MAX_FEE, 16)}%`}
      </div>
      <div className="earn-cdp-face-grid">
        {vaultFace ? (
          <div className="earn-cdp-face-card live">{vaultFace}</div>
        ) : vaultErr ? (
          <div className="earn-cdp-face-card warn">
            Collateral ratio · {vaultErr}
          </div>
        ) : /^0x[a-fA-F0-9]{40}$/.test(address ?? "") ? (
          <div className="earn-cdp-face-card">Collateral ratio · reading vault…</div>
        ) : (
          <div className="earn-cdp-face-card">
            Set a valid desk address to read the vault
          </div>
        )}
      </div>
      {hintLine ? <div className="hint addr-live">{hintLine}</div> : null}
      <label className="hint">
        Op
        <select
          value={op}
          disabled={signing}
          onChange={(e) => {
            setOp(e.target.value as Op);
            invalidateDraft();
          }}
        >
          <option value="open">Open vault</option>
          <option value="add">Add PLS coll</option>
          <option value="draw">Draw USDL</option>
          <option value="repay">Repay USDL</option>
          <option value="close">Close vault</option>
        </select>
      </label>
      {op === "open" ? (
        <div className="hint law">
          Open · one sign: collateral in and debt out. Ratio is the NICR line
          after Preview.
        </div>
      ) : op === "add" ? (
        <div className="hint law">Add coll · own sign · USDL debt does not change</div>
      ) : op === "draw" ? (
        <div className="hint law">Draw debt · own sign · PLS collateral does not change</div>
      ) : op === "repay" ? (
        <div className="hint law">
          Repay · own sign · amount ≥ vault debt stamps clear-sign as full
        </div>
      ) : op === "close" ? (
        <div className="hint law">
          Close · closeTrove · not a repay (pays remaining debt in one call)
        </div>
      ) : null}
      {op === "open" || op === "add" ? (
        <label className="hint">
          PLS collateral
          <input
            value={collPls}
            disabled={signing}
            onChange={(e) => {
              setCollPls(e.target.value);
              invalidateDraft();
            }}
          />
        </label>
      ) : null}
      {op === "open" || op === "draw" || op === "repay" ? (
        <label className="hint">
          USDL
          <input
            value={usdl}
            disabled={signing}
            onChange={(e) => {
              setUsdl(e.target.value);
              invalidateDraft();
            }}
          />
        </label>
      ) : null}
      <button type="button" onClick={() => void arm()} disabled={arming || signing}>
        {arming
          ? "Reading hints…"
          : op === "open"
            ? "Preview open (coll + debt)"
            : op === "add"
              ? "Preview add coll"
              : op === "draw"
                ? "Preview draw debt"
                : op === "repay"
                  ? "Preview repay"
                  : "Preview close"}
      </button>
      {flow.preview ? (
        <>
          <ClearSignTxSummary
            lines={flow.preview}
            addressSource={flow.addressSource}
            footer={flow.hint}
          />
          <TxRiskStrip
            tokenAddress={
              op === "draw" || op === "repay" ? LL_CONTRACTS.usdlToken : null
            }
            amountHuman={
              op === "open" || op === "add"
                ? collPls
                : op === "draw" || op === "repay"
                  ? usdl
                  : null
            }
            fromAddress={address}
            trustedAddresses={[LL_CONTRACTS.borrowerOperations]}
          />
          <div className="title-row" style={{ gap: 6 }}>
            <button
              type="button"
              disabled={!flow.canBroadcast || signing}
              onClick={(event) => void flow.confirm(event.nativeEvent)}
            >
              {signing
                ? flow.signingFace ?? "Signing…"
                : "Confirm"}
            </button>
            <button type="button" disabled={signing} onClick={flow.cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : null}
      {flow.error ? <div className="hint law">{flow.error}</div> : null}
      {flow.txHashes.length > 0 ? (
        <div className="hint">
          tx {flow.txHashes.map((h) => h.slice(0, 10)).join(" · ")}…
        </div>
      ) : null}
      <LiquidLoansStabilityFold />
      <LiquidLoansRedeemFold />
    </div>
  );
}
