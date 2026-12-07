"""G11 — MCP desk manifest cannot advertise broadcast / sign helpers."""
import re
import unittest
from pathlib import Path

_BROADCAST_HELPER = re.compile(
    r"(send_?tx|broadcast|sign_?tx|clear_?sign|prepare_?transaction|write_contract|eth_send)",
    re.IGNORECASE,
)

_TOOL_DEF = re.compile(r"@server\.tool\(\)\s*\ndef\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(")

_REPORT_MCP = Path(__file__).resolve().parent / "pulse_worker" / "report_mcp.py"


def _read_report_mcp_source() -> str:
    return _REPORT_MCP.read_text(encoding="utf-8")


def _parse_allowlisted_tools(source: str) -> frozenset[str]:
    match = re.search(
        r"ALLOWLISTED_MCP_TOOLS\s*=\s*frozenset\(\{([^}]+)\}\)",
        source,
        re.DOTALL,
    )
    if not match:
        raise AssertionError("ALLOWLISTED_MCP_TOOLS not found in report_mcp.py")
    inner = match.group(1)
    names = re.findall(r'"([a-z_][a-z0-9_]*)"', inner)
    if not names:
        raise AssertionError("ALLOWLISTED_MCP_TOOLS parsed empty")
    return frozenset(names)


class McpManifestTest(unittest.TestCase):
    def setUp(self) -> None:
        self.source = _read_report_mcp_source()
        self.allowlist = _parse_allowlisted_tools(self.source)
        self.registered = set(_TOOL_DEF.findall(self.source))
        self.registered.add("read_table")

    def test_allowlist_excludes_broadcast_helpers(self):
        for name in self.allowlist:
            self.assertIsNone(
                _BROADCAST_HELPER.search(name),
                f"allowlisted tool looks like broadcast helper: {name}",
            )

    def test_registered_tools_are_subset_of_allowlist(self):
        extra = self.registered - set(self.allowlist)
        self.assertFalse(
            extra,
            f"MCP tools registered but not allowlisted: {sorted(extra)}",
        )
        for name in self.registered:
            self.assertIsNone(
                _BROADCAST_HELPER.search(name),
                f"registered MCP tool looks like broadcast helper: {name}",
            )

    def test_allowlist_matches_registered_surface(self):
        stale = set(self.allowlist) - self.registered
        self.assertFalse(
            stale,
            f"allowlist names with no @server.tool handler: {sorted(stale)}",
        )


if __name__ == "__main__":
    unittest.main()