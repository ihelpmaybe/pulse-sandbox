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
): string {
  if (signing) {
    if (signingFace) return signingFace;
    if (addressSource === "lab") return "Sending practice tx…";
    if (addressSource === "injected") return "Confirm in wallet…";
    return "Confirm on device…";
  }
  if (addressSource === "lab") return "Broadcast practice tx";
  if (addressSource === "injected") return "Confirm in wallet";
  return "Sign on device";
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
