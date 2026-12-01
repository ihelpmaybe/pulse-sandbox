/** @deprecated Split into TrezorSuiteNode + TrezorWalletNode. Re-export for safety. */
export {
  TrezorWalletNode as HardwareWalletNode,
  makeTrezorWalletNode as makeHardwareWalletNode,
} from "./TrezorWalletNode";
