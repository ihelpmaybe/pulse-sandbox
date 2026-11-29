# Desk defense (user-facing)

Not an audit. Standing rules so the desk does not make poison/dust easy.

## Address poison (lookalike)

1. Attacker watches a real send to `0xABCD…WXYZ`.
2. They generate an address with the **same start + end**, send a **tiny** inbound to the victim.
3. Victim copies “recent From” and pays the attacker next time.

**Desk:** full Pay-to on clear-sign (middle highlighted) · lookalike warn vs prior clear-signed dests · never treat inbound From as a contact book.

## Dust / unpriced

Tiny junk tokens in the bag stay **hidden by default**. Unpriced ≠ “worth chasing.”

## Shipped

- Lookalike warn vs prior clear-signed dests (`addressDefense`)
- Full Pay-to on clear-sign (middle bold)
- Send face live verify + poison tip
- Bag: unpriced/dust hidden by default
- Wallet Watch tokentx: tiny ↓ inbound tagged **dust** (never paste sender as To)

## Still open

- ETH-home send path same strip parity
- Optional ENS / known-label book (manual only)
