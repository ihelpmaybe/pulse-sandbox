# LIB-d71bd75655 already true

`src/lib/contractAudit.ts` `checkDeclaredContract` reads `eth_getCode` on the declared chain and, on PulseChain 369, asks Blockscout whether source is verified. Shelf audit (`src/ui/shelfTree.tsx`) runs that check beside every declared contract when the desk chain matches.
