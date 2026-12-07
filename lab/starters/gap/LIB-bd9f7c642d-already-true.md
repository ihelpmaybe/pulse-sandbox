# LIB-bd9f7c642d already true

The Coinbase on-ramp in src/OnrampNode.tsx displays its destination and opens the provider in a new tab for payment and withdrawal. src/ui/OnrampFeePanel.tsx labels the editable fee inputs as manual, and src/modules/onramp.ts marks the default fee legs as manual or estimated. The door makes no live checkout or quote claim.
