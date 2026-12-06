from pathlib import Path
import json
import subprocess
from threading import Lock
from time import monotonic
from uuid import uuid4

from mcp.server.fastmcp import FastMCP

from .serve_health import read_table


server = FastMCP("Pulse Desk reports")
server.tool()(read_table)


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
    """Read a view or pure method on local PulseChain. Pass large integers as decimal strings."""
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
    """Read one ERC-20 balance in raw token units from local PulseChain."""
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
    """Inspect supplied shelf metadata offline. This checks declarations only."""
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
    return {"scope": "supplied metadata", "status": "fail" if issues else "pass", "issues": issues}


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
def write_report_md(title: str, body: str, template_id: str, provenance: str, sources: list[str]) -> str:
    """Save a report. Describe how it was produced and cite the files, packs or URLs used."""
    if not all(value.strip() for value in (title, body, template_id, provenance)):
        raise ValueError("Title, body, template ID and provenance are required.")
    if not sources or any(not source.strip() for source in sources):
        raise ValueError("Provide at least one source and omit blank references.")
    references = "\n".join(f"- {source.strip()}" for source in sources)
    name = f"report-{uuid4().hex}.md"
    markdown = (
        f"# {title}\n\n{body}\n\nTemplate: {template_id}\n\n"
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


def main() -> None:
    server.run(transport="stdio")
