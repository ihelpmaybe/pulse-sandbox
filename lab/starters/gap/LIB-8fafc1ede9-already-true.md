# LIB-8fafc1ede9 · PLS send already true

The Send face in `src/ui/WalletActionsPanel.tsx` defaults to PLS, validates the recipient, and arms a Clear-Sign review. In `src/chain/actions/walletBasics.ts`, `prepareSendPls` rejects invalid or nonpositive amounts and builds a native transfer to the recipient with the parsed value and empty calldata. The panel invokes confirmation through a separate user action.
