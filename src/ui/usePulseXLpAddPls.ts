import { useCallback, useState } from "react";
import type { Address, Hex } from "viem";
import {
  parseAmount,
  prepareAddLiquidityETH,
  PULSEX_V2_ROUTER,
  type PreparedLpTx,
} from "../chain/pulsexLp";
import { readAllowance } from "../chain/pulsex";
import type { AddressSource } from "../desk/DeskContext";
import {
  deskBroadcastHint,
  deskCanBroadcast,
  signAndBroadcastDesk,
} from "../lab/signDeskTx";
import { plainConnectError } from "../trezor/plainConnectError";
import type { CoinDef } from "../modules/coins";
import type { ClearSignTxLine } from "./ClearSignTxSummary";

type Phase = "idle" | "preview" | "signing" | "done";

export function usePulseXLpAddPls(args: {
  rpcUrl: string;
  address: string | null;
  addressSource: AddressSource;
  derivationPath: string | null;
  chainId: number;
  token: CoinDef | undefined;
  plsHuman: string;
  tokenHuman: string;
  slippageBps: number;
  onError: (msg: string | null) => void;
}) {
  const {
    rpcUrl,
    address,
    addressSource,
    derivationPath,
    chainId,
    token,
    plsHuman,
    tokenHuman,
    slippageBps,
    onError,
  } = args;

  const [phase, setPhase] = useState<Phase>("idle");
  const [signPreview, setSignPreview] = useState<ClearSignTxLine[] | null>(
    null,
  );
  const [pendingLp, setPendingLp] = useState<PreparedLpTx | null>(null);
  const [pendingAmountToken, setPendingAmountToken] = useState<bigint | null>(
    null,
  );
  const [txHash, setTxHash] = useState<string | null>(null);

  const canBroadcast = deskCanBroadcast({
    addressSource,
    rpcUrl,
    from: address,
  });

  const runAdd = useCallback(async () => {
    onError(null);
    setTxHash(null);
    if (!address) {
      onError("Set a signer — Practice money (top bar) or Wallet module export");
      return;
    }
    if (!token) {
      onError("no token selected");
      return;
    }

    const amountEth = parseAmount(plsHuman, 18);
    const amountToken = parseAmount(tokenHuman, token.decimals);
    if (amountEth === null || amountToken === null) {
      onError("bad amount");
      return;
    }
    if (amountEth <= 0n || amountToken <= 0n) {
      onError("amounts must be > 0");
      return;
    }

    const prepared = prepareAddLiquidityETH({
      token,
      amountTokenDesired: amountToken,
      amountEthDesired: amountEth,
      recipient: address as Address,
      slippageBps,
    });

    const preview: ClearSignTxLine[] = [];
    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      preview.push({
        chainId,
        label: `Approve ${token.symbol} for Router02`,
        to: prepared.approveTo,
        valueWei: 0n,
        data: prepared.approveData,
      });
    }
    preview.push({
      chainId,
      label: `addLiquidityETH · PLS + ${token.symbol}`,
      to: prepared.to,
      valueWei: prepared.value,
      data: prepared.data as Hex,
    });

    setSignPreview(preview);
    setPendingLp(prepared);
    setPendingAmountToken(amountToken);
    setPhase("preview");
  }, [chainId, address, onError, plsHuman, slippageBps, token, tokenHuman]);

  const clearPreview = useCallback(() => {
    setSignPreview(null);
    setPendingLp(null);
    setPendingAmountToken(null);
    setPhase((p) => (p === "preview" || p === "signing" ? "idle" : p));
  }, []);

  const runConfirmSign = useCallback(async () => {
    if (!pendingLp || pendingAmountToken === null || !address) return;
    if (!canBroadcast) {
      onError(deskBroadcastHint({ addressSource, rpcUrl, from: address }));
      return;
    }

    setPhase("signing");
    const prepared = pendingLp;
    const amountToken = pendingAmountToken;
    const errOf = (e: string) =>
      addressSource === "trezor" ? plainConnectError(e) : e;

    if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
      const allow = await readAllowance(
        rpcUrl,
        prepared.approveTo,
        address as Address,
        PULSEX_V2_ROUTER,
      );
      if (!allow.ok) {
        setPhase("preview");
        onError(allow.error);
        return;
      }
      if (allow.allowance < amountToken) {
        const appr = await signAndBroadcastDesk({
          reviewed: signPreview,
          rpcUrl,
          from: address as Address,
          addressSource,
          derivationPath,
          tx: {
            to: prepared.approveTo,
            data: prepared.approveData,
            value: 0n,
            chainId,
          },
        });
        if (!appr.ok) {
          onError(`approve: ${errOf(appr.error)}`);
          setPhase("preview");
          return;
        }
      }
    }

    const add = await signAndBroadcastDesk({
      reviewed: signPreview,
      rpcUrl,
      from: address as Address,
      addressSource,
      derivationPath,
      tx: {
        to: prepared.to,
        data: prepared.data as Hex,
        value: prepared.value,
        chainId,
      },
    });

    if (!add.ok) {
      onError(errOf(add.error));
      setPhase("preview");
      return;
    }

    setTxHash(add.hash);
    setSignPreview(null);
    setPendingLp(null);
    setPendingAmountToken(null);
    setPhase("done");
  }, [
    signPreview,
    address,
    addressSource,
    canBroadcast,
    chainId,
    derivationPath,
    onError,
    pendingAmountToken,
    pendingLp,
    rpcUrl,
  ]);

  return {
    phase,
    signPreview,
    txHash,
    canBroadcast,
    runAdd,
    runConfirmSign,
    clearPreview,
  };
}