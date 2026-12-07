from pathlib import Path
import json
import subprocess
from threading import Lock
from time import monotonic
from uuid import uuid4

from mcp.server.fastmcp import FastMCP

from .serve_health import read_table as _read_table_raw


server = FastMCP("Pulse Desk reports")


@server.tool()
def read_table(table_id: str) -> dict:
    """Read a worker research table — same worker-table-v1 envelope as desk HTTP export."""
    return _read_table_raw(table_id)

# Community / dynamic tools may only appear when listed here (H4).
ALLOWLISTED_MCP_TOOLS = frozenset({
    "read_table",
    "abi_face",
    "contract_read",
    "erc20_balance",
    "audit_module",
    "audit_desk_community",
    "write_report_md",
    "list_reports",
    "read_report",
    "list_allowlisted_tools",
})


@server.tool()
def list_allowlisted_tools() -> dict:
    """Return MCP tool ids the desk permits agents to advertise. Unlisted community tools stay hidden."""
    return {
        "policy": "allowlist-only",
        "tools": sorted(ALLOWLISTED_MCP_TOOLS),
    }


_read_lock = Lock()
_face_cache = {}


@server.tool()
def abi_face(address: str) -> dict:
    """Look up a PulseChain address using the desk's verified ABI dig."""
    key = address.strip()
    root = Path(__file__).resolve().parents[2]
    with _read_lock:
        cached = _face_cache.get(key)
        if cached and monotonic() < cached[0]:
            return cached[1]
        result = subprocess.run(
            ["node", "--import", "tsx", "scripts/mcp-abi-face.mts"],
            cwd=root, input=json.dumps(key), encoding="utf-8", capture_output=True, timeout=45,
        )
        if result.returncode:
            raise ValueError(result.stderr.strip() or "ABI lookup failed.")
        payload = json.loads(result.stdout)
        face = payload["face"]
        if face.get("error") != "bad address":
            if len(_face_cache) >= 128 and key not in _face_cache:
                del _face_cache[next(iter(_face_cache))]
            _face_cache[key] = (monotonic() + payload["ttlSeconds"], face)
        return face


@server.tool()
def contract_read(address: str, abi: list[dict], method: str, args: list) -> dict:
    """Read a view or pure method using the desk-selected PulseChain RPC. Pass large integers as decimal strings."""
    script = Path(__file__).resolve().parents[2] / "scripts" / "mcp-contract-read.mjs"
    request = json.dumps(dict(address=address, abi=abi, method=method, args=args))
    with _read_lock:
        result = subprocess.run(["node", str(script)], input=request, encoding="utf-8",
                                capture_output=True, timeout=25)
    if result.returncode:
        raise ValueError(result.stderr.strip() or "Contract read failed.")
    return json.loads(result.stdout)


@server.tool()
def erc20_balance(token: str, account: str) -> dict:
    """Read one ERC-20 balance in raw token units using the desk-selected PulseChain RPC."""
    balance_of = {
        "type": "function", "name": "balanceOf", "stateMutability": "view",
        "inputs": [{"name": "account", "type": "address"}],
        "outputs": [{"name": "", "type": "uint256"}],
    }
    reply = contract_read(token, [balance_of], "balanceOf", [account])
    return {"chainId": reply["chainId"], "token": reply["address"],
            "account": account, "balanceRaw": reply["value"]}


@server.tool()
def audit_module(module: dict) -> dict:
    """Check supplied shelf declarations offline and return findings and a Markdown report."""
    issues = []
    for field in ("id", "label", "kind", "group"):
        if not isinstance(module.get(field), str) or not module[field].strip():
            issues.append(f"Missing or invalid {field}")
    for field in ("canSign", "locked"):
        if type(module.get(field)) is not bool:
            issues.append(f"Missing or invalid {field}")
    deps = module.get("requires", [])
    if not isinstance(deps, list) or any(not isinstance(dep, str) or not dep.strip() for dep in deps):
        issues.append("Invalid requires list")
    status = "fail" if issues else "pass"
    fields = []
    for field in ("label", "id", "kind", "group", "canSign", "locked", "requires"):
        value = module.get(field, [] if field == "requires" else None)
        fields.append(f"    {field}: {json.dumps(value, ensure_ascii=False)}")
    fields.extend(f"    Issue: {issue}" for issue in issues)
    markdown = "\n".join([
        "# Module audit", "", "Scope: Supplied metadata field validation.",
        "", f"**Metadata verdict: {status.title()}**", "", *fields, "",
    ])
    return {"scope": "supplied metadata", "status": status, "issues": issues, "markdown": markdown}


@server.tool()
def audit_desk_community(modules: list[dict]) -> dict:
    """Check a supplied registry export, including duplicate IDs and missing dependencies."""
    ids = set()
    issues = []
    for index, module in enumerate(modules):
        issues.extend(f"Row {index + 1}: {issue}" for issue in audit_module(module)["issues"])
        key = module.get("id")
        if isinstance(key, str):
            if key in ids:
                issues.append(f"Duplicate module ID: {key}")
            ids.add(key)
    for index, module in enumerate(modules):
        deps = module.get("requires", [])
        if isinstance(deps, list):
            issues.extend(f"Row {index + 1}: missing dependency {dep}"
                          for dep in deps if isinstance(dep, str) and dep not in ids)
    return {"scope": "supplied registry", "count": len(modules),
            "status": "fail" if issues else "pass", "issues": issues}


@server.tool()
def write_report_md(title: str, body: str, template_id: str, provenance: str,
                    sources: list[str], results: dict | list | None = None) -> str:
    """Save a sourced report, optionally embedding reproducible JSON results."""
    if not all(value.strip() for value in (title, body, template_id, provenance)):
        raise ValueError("Title, body, template ID and provenance are required.")
    if not sources or any(not source.strip() for source in sources):
        raise ValueError("Provide at least one source and omit blank references.")
    references = "\n".join(f"- {source.strip()}" for source in sources)
    name = f"report-{uuid4().hex}.md"
    result_section = ""
    if results is not None:
        serialized = json.dumps(results, sort_keys=True, indent=2, allow_nan=False)
        result_section = "\n\n## Results\n\n" + "\n".join(
            "    " + line for line in serialized.split("\n")
        )
    markdown = (
        f"# {title}\n\n{body}{result_section}\n\nTemplate: {template_id}\n\n"
        f"Provenance: {provenance.strip()}\n\n## Sources\n\n{references}\n"
    )
    result = subprocess.run(
        ["node", str(Path("scripts/write-desk-report.mjs").resolve()), name],
        input=markdown.encode("utf-8"),
        capture_output=True,
    )
    if result.returncode:
        raise ValueError("Could not save report. Check the Desk root and the 1 MiB report limit.")
    return f"reports/{name}"


@server.tool()
def list_reports() -> dict:
    """List report filenames under reports/ (allowlisted read)."""
    root = Path(__file__).resolve().parents[2] / "reports"
    if not root.is_dir():
        return {"reports": []}
    names = sorted(p.name for p in root.glob("report-*.md") if p.is_file())
    return {"reports": names}


@server.tool()
def read_report(name: str) -> dict:
    """Read one allowlisted report-*.md from reports/."""
    safe = Path(name).name
    if not safe.startswith("report-") or not safe.endswith(".md"):
        raise ValueError("Report name must look like report-<id>.md")
    path = Path(__file__).resolve().parents[2] / "reports" / safe
    if not path.is_file():
        raise ValueError("Report not found.")
    text = path.read_text(encoding="utf-8")
    if len(text.encode("utf-8")) > 1_048_576:
        raise ValueError("Report exceeds 1 MiB.")
    return {"name": safe, "markdown": text}


def main() -> None:
    server.run(transport="stdio")
