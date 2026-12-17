from pathlib import Path
import json
import re
import subprocess
from threading import Lock
from time import monotonic
from uuid import uuid4

from mcp.server.fastmcp import FastMCP

from .serve_health import read_table as _read_table_raw


_REPO_ROOT = Path(__file__).resolve().parents[2]
_MAX_REPORT_BYTES = 1_048_576
_REPORT_NAME_RE = re.compile(r"^report-[A-Za-z0-9_-]{1,72}\.md$")

server = FastMCP("Pulse Desk reports")


@server.tool()
def read_table(table_id: str) -> dict:
    """Read a worker research table — same worker-table-v1 envelope as desk HTTP export."""
    return _read_table_raw(table_id)


# Community / dynamic tools may only appear when listed here.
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
_face_cache: dict[str, tuple[float, dict]] = {}


@server.tool()
def abi_face(address: str) -> dict:
    """Look up a PulseChain address using the desk's verified ABI dig."""
    if not isinstance(address, str) or not address.strip():
        raise ValueError("Address is required.")
    key = address.strip()
    with _read_lock:
        cached = _face_cache.get(key)
        if cached and monotonic() < cached[0]:
            return cached[1]
        try:
            result = subprocess.run(
                ["node", "--import", "tsx", "scripts/mcp-abi-face.mts"],
                cwd=_REPO_ROOT,
                input=json.dumps(key),
                encoding="utf-8",
                capture_output=True,
                timeout=45,
            )
        except subprocess.TimeoutExpired as exc:
            raise ValueError("ABI lookup timed out.") from exc
        except OSError as exc:
            raise ValueError("ABI lookup helper could not start.") from exc
        if result.returncode:
            raise ValueError(result.stderr.strip() or "ABI lookup failed.")
        try:
            payload = json.loads(result.stdout)
        except ValueError as exc:
            raise ValueError("ABI lookup returned invalid JSON.") from exc
        if not isinstance(payload, dict) or not isinstance(payload.get("face"), dict):
            raise ValueError("ABI lookup returned an unexpected payload.")
        face = payload["face"]
        if face.get("error") != "bad address":
            if len(_face_cache) >= 128 and key not in _face_cache:
                del _face_cache[next(iter(_face_cache))]
            ttl = payload.get("ttlSeconds", 0)
            ttl_sec = max(0.0, float(ttl)) if isinstance(ttl, (int, float)) else 0.0
            _face_cache[key] = (monotonic() + ttl_sec, face)
        return face


@server.tool()
def contract_read(address: str, abi: list[dict], method: str, args: list) -> dict:
    """Read a view or pure method using the desk-selected PulseChain RPC. Pass large integers as decimal strings."""
    script = _REPO_ROOT / "scripts" / "mcp-contract-read.mjs"
    request = json.dumps(dict(address=address, abi=abi, method=method, args=args))
    with _read_lock:
        try:
            result = subprocess.run(
                ["node", str(script)],
                cwd=_REPO_ROOT,
                input=request,
                encoding="utf-8",
                capture_output=True,
                timeout=25,
            )
        except subprocess.TimeoutExpired as exc:
            raise ValueError("Contract read timed out.") from exc
        except OSError as exc:
            raise ValueError("Contract read helper could not start.") from exc
    if result.returncode:
        raise ValueError(result.stderr.strip() or "Contract read failed.")
    try:
        return json.loads(result.stdout)
    except ValueError as exc:
        raise ValueError("Contract read returned invalid JSON.") from exc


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
    if not isinstance(module, dict):
        issues = ["Module entry must be an object"]
        markdown = "\n".join([
            "# Module audit", "", "Scope: Supplied metadata field validation.",
            "", "**Metadata verdict: Fail**", "", "    Issue: Module entry must be an object", "",
        ])
        return {"scope": "supplied metadata", "status": "fail", "issues": issues, "markdown": markdown}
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
    if not isinstance(modules, list):
        raise ValueError("Modules must be a list of objects.")
    ids = set()
    issues = []
    for index, module in enumerate(modules):
        issues.extend(f"Row {index + 1}: {issue}" for issue in audit_module(module)["issues"])
        if not isinstance(module, dict):
            continue
        key = module.get("id")
        if isinstance(key, str):
            if key in ids:
                issues.append(f"Duplicate module ID: {key}")
            ids.add(key)
    for index, module in enumerate(modules):
        if not isinstance(module, dict):
            continue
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
    if not all(isinstance(value, str) and value.strip() for value in (title, body, template_id, provenance)):
        raise ValueError("Title, body, template ID and provenance are required.")
    if not isinstance(sources, list) or not sources or any(not isinstance(source, str) or not source.strip() for source in sources):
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
    payload_bytes = markdown.encode("utf-8")
    if len(payload_bytes) > _MAX_REPORT_BYTES:
        raise ValueError("Report exceeds the 1 MiB report limit.")
    script = _REPO_ROOT / "scripts" / "write-desk-report.mjs"
    try:
        result = subprocess.run(
            ["node", str(script), name],
            cwd=_REPO_ROOT,
            input=payload_bytes,
            capture_output=True,
            timeout=25,
        )
    except subprocess.TimeoutExpired as exc:
        raise ValueError("Saving report timed out.") from exc
    except OSError as exc:
        raise ValueError("Report writer helper could not start.") from exc
    if result.returncode:
        raise ValueError("Could not save report. Check the Desk root and the 1 MiB report limit.")
    return f"reports/{name}"


@server.tool()
def list_reports() -> dict:
    """List report filenames under reports/ (allowlisted read)."""
    root = _REPO_ROOT / "reports"
    if root.is_symlink() or not root.is_dir():
        return {"reports": []}
    resolved_root = root.resolve()
    names = sorted(
        p.name
        for p in root.glob("report-*.md")
        if _REPORT_NAME_RE.match(p.name)
        and not p.is_symlink()
        and p.is_file()
        and p.resolve().parent == resolved_root
    )
    return {"reports": names}


@server.tool()
def read_report(name: str) -> dict:
    """Read one allowlisted report-*.md from reports/."""
    if not isinstance(name, str) or "/" in name or "\\" in name or not _REPORT_NAME_RE.match(name):
        raise ValueError("Report name must look like report-<id>.md")
    root = _REPO_ROOT / "reports"
    if root.is_symlink() or not root.is_dir():
        raise ValueError("Report not found.")
    path = root / name
    if path.is_symlink() or not path.is_file():
        raise ValueError("Report not found.")
    if path.resolve().parent != root.resolve():
        raise ValueError("Report path outside reports directory.")
    try:
        with path.open("rb") as stream:
            raw = stream.read(_MAX_REPORT_BYTES + 1)
    except OSError as exc:
        raise ValueError("Could not read report.") from exc
    if len(raw) > _MAX_REPORT_BYTES:
        raise ValueError("Report exceeds 1 MiB.")
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError("Report is not valid UTF-8.") from exc
    return {"name": name, "markdown": text}


def main() -> None:
    server.run(transport="stdio")
