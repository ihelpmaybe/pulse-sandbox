"""OpenBB C2 optional — bridge / DEX quote research reads (read-only planning)."""
from __future__ import annotations

from datetime import datetime, timezone

OPENBB_PROVIDER_ID = "obb.pulse.bridge_dex_quotes"

# Static planning index — live quotes stay on desk modules + clear-sign path.
_BRIDGE_DEX_READS: tuple[dict[str, str], ...] = (
    {
        "venue": "trade-pulsex",
        "kind": "dex",
        "readPath": "PulseX swap panel · viem quote read",
        "notes": "Stamp on node · never auto-broadcast",
    },
    {
        "venue": "trade-9mm",
        "kind": "dex",
        "readPath": "9mm V2/V3 quote on desk",
        "notes": "Human signs via Connect",
    },
    {
        "venue": "entry-rubic",
        "kind": "agg",
        "readPath": "Rubic quote panel · off-chain aggregator read",
        "notes": "Bridge legs separate from swap stamp",
    },
    {
        "venue": "bridge-provex",
        "kind": "bridge",
        "readPath": "ProveX protocolFee eth_call",
        "notes": "Door UX · P2P off-desk",
    },
    {
        "venue": "pulse-bridge",
        "kind": "bridge",
        "readPath": "OmniBridge door · manual fee story",
        "notes": "No invented bridge quote",
    },
    {
        "venue": "entry-liberty",
        "kind": "bridge",
        "readPath": "Liberty Swap quote stamp on corridor",
        "notes": "Read-only until user signs",
    },
)


def bridge_dex_quotes_table() -> dict:
    at = datetime.now(timezone.utc).isoformat()
    return {
        "id": "bridge-dex-quotes",
        "title": "Bridge & DEX quote research reads",
        "columns": [
            {"key": "venue", "label": "Desk module"},
            {"key": "kind", "label": "Kind"},
            {"key": "readPath", "label": "Read path"},
            {"key": "notes", "label": "Notes"},
        ],
        "rows": [dict(row) for row in _BRIDGE_DEX_READS],
        "provenance": {
            "readKind": "offchain-research",
            "sources": [OPENBB_PROVIDER_ID, "lab/openbb/bridge_dex_quotes.py"],
            "chainId": 369,
            "at": at,
        },
    }