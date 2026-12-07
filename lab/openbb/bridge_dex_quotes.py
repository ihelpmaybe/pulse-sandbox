"""OpenBB provider stub — re-export worker table builder for optional `openbb-pulsechain` packaging."""

from pulse_worker.openbb_bridge_dex import OPENBB_PROVIDER_ID, bridge_dex_quotes_table

__all__ = ["OPENBB_PROVIDER_ID", "bridge_dex_quotes_table"]