/** Map Connect / Suite / device errors to one plain line for the desk. */

/** User dismissed Connect / Suite UI — trade panels should drop preview. */
export function isConnectUserAbort(raw: string): boolean {
  const s = raw.trim();
  return /cancel|cancelled|canceled|Failure_ActionCancelled|user closed|closed the (popup|window)|popup.*closed|PopupClosed|dismissed/i.test(
    s,
  );
}

export function plainConnectError(raw: string): string {
  const s = raw.trim();
  if (!s) return "Connect request failed — try again.";
  if (
    /user closed|closed the (popup|window)|popup.*closed|PopupClosed|dismissed/i.test(
      s,
    )
  ) {
    return "User closed the Suite popup — open again and retry.";
  }
  if (/cancel|cancelled|canceled|Failure_ActionCancelled/i.test(s)) {
    return "Cancelled on device or in Suite.";
  }
  if (
    /busy|in use|Device_Busy|call in progress|another call|session occupied/i.test(
      s,
    )
  ) {
    return "Device busy — finish or cancel the open Suite prompt, then retry.";
  }
  if (/timeout|timed out/i.test(s)) {
    return "Suite or device did not answer in time.";
  }
  if (/device not found|no device|not connected|transport/i.test(s)) {
    return "No device on the wire — unlock Trezor and open Suite Desktop.";
  }
  if (/bridge/i.test(s)) {
    return "Bridge or Suite transport failed — check Suite is running.";
  }
  if (/popup|blocked|window\.open/i.test(s)) {
    return "Suite popup blocked — allow popups for this desk, then retry.";
  }
  if (/init|manifest|not initialized/i.test(s)) {
    return "Connect not started — use Init Connect on the Suite module.";
  }
  if (/permission|denied|rejected/i.test(s)) {
    return "Suite rejected the request — allow this app in Trezor Suite.";
  }
  if (/ethereumGetAddress|address export/i.test(s)) {
    return "Could not read address from device.";
  }
  if (s.length > 140) return `${s.slice(0, 137)}…`;
  return s;
}
