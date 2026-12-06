WalletSendNode renders LookalikeAckGate, which blocks confirmation and labels a mismatched middle. PortfolioBagPanel shows the hidden count and a reversible Show/Hide unpriced or dust-like control. Verified by source inspection and npm run typecheck.

Window verification: WalletSendNode.tsx wraps confirmation in LookalikeAckGate, and PortfolioBagPanel.tsx labels both visibility settings with the dust count. Typecheck passed.

2026-12-04 source check. WalletSendNode.tsx:222-256 gates confirmation. PortfolioBagPanel.tsx:243 shows the dust count and changes the action between Show and Hide.
Desk recheck: the bag toggle changes the rendered holdings and reports the hidden count. The send confirmation is inside LookalikeAckGate. Typecheck passed.
Current desk window verified WalletSendNode wraps the send confirmation in LookalikeAckGate and PortfolioBagPanel exposes both dust visibility actions. Typecheck passed.

Desk verification (2026-12-04). LookalikeAckGate reports a mismatched middle and passes blocked to the send confirmation. PortfolioBagPanel uses showDust for both the visible holdings and the Show/Hide label.
Verified PortfolioBagPanel uses the same showDust state for the holdings list and its counted toggle, and WalletSendNode renders the lookalike gate.

src/WalletSendNode.tsx:232 uses the acknowledgement gate to disable confirmation, and src/ui/PortfolioBagPanel.tsx:156,243 applies and labels the dust visibility setting.
Desk acceptance recheck passed. The Show/Hide control counts dust-like holdings and changes faceRows, and an unacknowledged lookalike disables the wallet send confirmation.

2026-12-04 desk source verification (typecheck passed). PortfolioBagPanel labels the hidden dust count and toggles faceRows, and WalletSendNode disables confirmation while LookalikeAckGate reports blocked.
Desk pass: the bag starts with dust hidden and labels its Show/Hide action with the holding count. The lookalike gate can disable send confirmation. Typecheck passed.

Source inspection confirmed that Show/Hide changes the displayed dust rows and a mismatched middle address segment leaves the lookalike confirmation blocked.
Desk window recheck confirmed Show/Hide changes the bag rows and the send gate labels an incorrect middle address segment. Typecheck passed.
Desk source check (2026-12-04), typecheck passed. WalletSendNode uses LookalikeAckGate and PortfolioBagPanel toggles the dust rows with a count and a Show or Hide label.
Desk source verification found the send acknowledgement gate and reversible bag dust control. The desk typecheck passed.
Superseded by burn #6 ship. The combined row cap hid dust on large bags. PortfolioBagPanel now caps priced rows before appending dust. A 52-priced, 51-dust fixture included all 51 on Show and zero on Hide. Typecheck passed.
