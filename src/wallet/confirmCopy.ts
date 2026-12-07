/**
 * One place for signer confirm chrome (Lab HD · browser inject · Connect device).
 * Stops “Sign on device” lying to MetaMask users and “never broadcast” lying on Anvil.
 */

/** One line under “Review before send” — not legalese. */
export function clearSignLeadIn(): string {
  return "Check the network and amount for each step. Match the full recipient or spender address, including the middle characters, before confirming in your wallet.";
}

export function clearSignFooter(
  addressSource: string | null | undefined,
): string {
  if (addressSource === "lab") {
    return "Practice wallet · preview only on Pulse · broadcast only on local test chain (Anvil)";
  }
  if (addressSource === "injected") {
    return "Confirm in browser wallet (extension / device popup)";
  }
  if (addressSource === "trezor") {
    return "Review on screen, then sign on device · Connect → Suite → device";
  }
  return "Attach Browser wallet, Trezor, or Practice wallet to broadcast";
}

export function confirmBroadcastLabel(
  addressSource: string | null | undefined,
  signing: boolean,
  /** Multi-step clear-sign face from useClearSignFlow.signingFace */
  signingFace?: string | null,
  /** Lab HD on local Anvil #0 — matches lab/HARDWARE-HONEST.md */
  anvilSim?: boolean,
): string {
  if (signing) {
    if (signingFace) return signingFace;
    if (addressSource === "lab") {
      return anvilSim ? "Broadcasting Anvil sim…" : "Sending practice tx…";
    }
    if (addressSource === "injected") return "Confirm in wallet…";
    if (addressSource === "trezor") return "Confirm on device…";
    return "Attach signer…";
  }
  if (addressSource === "lab") {
    return anvilSim ? "Broadcast on Anvil (sim)" : "Broadcast practice tx";
  }
  if (addressSource === "injected") return "Confirm in wallet";
  if (addressSource === "trezor") return "Sign on device";
  return "Attach signer";
}

/** Quote / swap strip — injected (MetaMask) never reads “sign on device”. */
export function quoteFlowLawHint(
  addressSource: string | null | undefined,
  quoted: boolean,
  canBroadcast: boolean,
): string {
  if (quoted) {
    if (addressSource === "lab") {
      return canBroadcast
        ? "quoted · Anvil sim ready"
        : "quoted · Practice money preview path";
    }
    if (addressSource === "injected") {
      return "quoted · build preview before wallet confirm";
    }
    if (addressSource === "trezor") {
      return "quoted · build preview before device sign";
    }
    return "quoted · attach signer · preview before sign";
  }
  if (addressSource === "lab") {
    return canBroadcast
      ? "quote first · Anvil sim can broadcast"
      : "quote first · preview calldata (Anvil :8545 + #0 to send)";
  }
  if (addressSource === "injected") {
    return "quote first · preview then confirm in wallet";
  }
  if (addressSource === "trezor") {
    return "quote first · preview then sign on device";
  }
  return "quote first · attach signer · preview before sign";
}

/** Disabled control title when preview needs a signer. */
export function attachSignerTitle(
  addressSource: string | null | undefined,
): string {
  if (addressSource === "injected") {
    return "Attach a browser wallet extension first";
  }
  if (addressSource === "trezor") {
    return "Connect Trezor via Suite and get address first";
  }
  if (addressSource === "lab") {
    return "Practice wallet already set";
  }
  return "Attach Browser wallet, Trezor Connect, or Practice wallet";
}

export function lpBuildPreviewButtonLabel(
  addressSource: string | null | undefined,
  phase: "idle" | "preview" | "signing" | "done",
  hasAddress: boolean,
): string {
  if (phase === "done") return "Add again";
  if (!hasAddress) return "Attach signer first";
  if (addressSource === "lab") return "Preview LP calldata";
  if (phase === "preview") return "Rebuild preview";
  return "Build LP preview";
}

export function missingSignerHint(): string {
  return "Set signer — Browser wallet, Connect device, or Practice wallet";
}

export function lawBroadcastLine(
  addressSource: string | null | undefined,
  canBroadcast: boolean,
): string {
  if (!canBroadcast) {
    if (addressSource === "lab") {
      return "Practice money — preview only · pick local test network to send fake txs";
    }
    return "Attach a live signer to broadcast";
  }
  if (addressSource === "lab") return "Practice money · local test chain only";
  if (addressSource === "injected") return "Browser wallet · sends via your wallet";
  if (addressSource === "trezor") return "Trezor Connect · device clear-sign";
  return "";
}
