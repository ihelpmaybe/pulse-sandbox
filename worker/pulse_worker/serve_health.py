"""Stdlib-only health + command list for desk workerClient smoke."""
from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from .openbb_bridge_dex import OPENBB_PROVIDER_ID, bridge_dex_quotes_table
from .table_contract import WorkerTableContractError, worker_table_envelope

HOST = "127.0.0.1"
PORT = 8766
VERSION = "0.0.1"
CONTRACT = 1
DESK_POLICY = {"signing": "human-only", "canBroadcast": False}
SCHEMA_IDS = ("desk-snapshot-v1", "walk-pack-v1", "provenance-v1", "portfolio-report-v1", "module-manifest-v1", "worker-table-v1")
SCHEMA_ROOT = Path(__file__).resolve().parents[2] / "schemas"
SCHEMA_ROUTES = {f"/schemas/{name}.schema.json": SCHEMA_ROOT / f"{name}.schema.json" for name in SCHEMA_IDS}
TABLE_IDS = ("shared-schemas", "pack-catalog", "bridge-dex-quotes")
TABLE_ROUTES = {f"/tables/{name}": name for name in TABLE_IDS}
OPENBB_PROVIDERS = (OPENBB_PROVIDER_ID,)
MAX_JSON_FILE_BYTES = 1_048_576
MAX_COMMUNITY_PACKS = 256


def pack_catalog() -> dict:
    rows = [{"title": "Average CEX roundtrip", "origin": "Trusted (built into Desk)",
             "source": "builtin:route-walk-cex"}]
    directory = os.environ.get("PULSE_COMMUNITY_PACK_DIR")
    if directory:
        base = Path(directory)
        if not base.is_symlink() and base.is_dir():
            base_resolved = base.resolve()
            for count, path in enumerate(sorted(base.glob("*.json"))):
                if count >= MAX_COMMUNITY_PACKS:
                    break
                try:
                    if path.is_symlink() or not path.is_file():
                        continue
                    if path.resolve().parent != base_resolved:
                        continue
                    with path.open("rb") as stream:
                        raw = stream.read(MAX_JSON_FILE_BYTES + 1)
                    if len(raw) > MAX_JSON_FILE_BYTES:
                        continue
                    pack = json.loads(raw)
                except (OSError, ValueError, RecursionError):
                    continue
                if not isinstance(pack, dict) or type(pack.get("v")) is not int or pack["v"] != 1:
                    continue
                walk = pack.get("walk")
                if not isinstance(walk, dict) or not isinstance(walk.get("steps"), list):
                    continue
                walk_id = walk.get("id")
                if not isinstance(walk_id, str) or not walk_id.strip():
                    continue
                title = walk.get("title")
                rows.append({"title": title if isinstance(title, str) and title.strip() else walk_id,
                             "origin": "Community (local file)", "source": path.name})
    return {
        "id": "pack-catalog", "title": "Walk pack catalog",
        "columns": [{"key": "title", "label": "Pack"}, {"key": "origin", "label": "Origin"},
                    {"key": "source", "label": "Source"}],
        "rows": rows,
        "provenance": {"readKind": "offchain-research", "sources": [row["source"] for row in rows]},
    }


def read_table(table_id: str) -> dict:
    """Read a local worker table by ID — envelope matches worker-table-v1 + schemaId."""
    if table_id == "pack-catalog":
        raw = pack_catalog()
    elif table_id == "bridge-dex-quotes":
        raw = bridge_dex_quotes_table()
    elif table_id == "shared-schemas":
        raw = {
            "id": table_id,
            "title": "Shared pack schemas",
            "columns": [{"key": "id", "label": "Schema"}, {"key": "path", "label": "Repository file"}],
            "rows": [{"id": name, "path": f"schemas/{name}.schema.json"} for name in SCHEMA_IDS],
            "provenance": {"readKind": "offchain-research", "sources": ["schemas/"]},
        }
    else:
        raise ValueError(f"Unknown worker table: {table_id}")
    return worker_table_envelope(raw)


class _LoopbackThreadingHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


class Handler(BaseHTTPRequestHandler):
    timeout = 10

    def log_message(self, format: str, *args: object) -> None:
        return

    def _route_path(self) -> str:
        return urlsplit(self.path).path

    def _send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload).encode("utf-8")
        route = self._route_path()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        origin = self.headers.get("Origin", "")
        if origin and (route in {"/health", "/commands", "/tables"} or route in TABLE_ROUTES or route in SCHEMA_ROUTES):
            try:
                desk = urlsplit(origin)
                if (
                    desk.scheme in {"http", "https"}
                    and desk.username is None
                    and desk.password is None
                    and desk.hostname in {"localhost", "127.0.0.1", "::1"}
                ):
                    self.send_header("Access-Control-Allow-Origin", origin)
                    self.send_header("Vary", "Origin")
            except ValueError:
                pass
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self) -> None:
        route = self._route_path()
        if route in SCHEMA_ROUTES:
            schema_path = SCHEMA_ROUTES[route]
            try:
                if schema_path.is_symlink() or not schema_path.is_file():
                    raise OSError("schema unavailable")
                with schema_path.open("rb") as stream:
                    raw = stream.read(MAX_JSON_FILE_BYTES + 1)
                if len(raw) > MAX_JSON_FILE_BYTES:
                    raise OSError("schema too large")
                schema = json.loads(raw.decode("utf-8-sig"))
            except (OSError, ValueError):
                self._send_json(503, {"error": "schema unavailable"})
                return
            self._send_json(200, schema)
            return
        if route == "/tables":
            self._send_json(200, {"tables": list(TABLE_IDS)})
            return
        if route in TABLE_ROUTES:
            try:
                self._send_json(200, read_table(TABLE_ROUTES[route]))
            except (ValueError, WorkerTableContractError) as err:
                self._send_json(500, {"error": str(err)})
            return
        if route == "/health":
            self._send_json(
                200,
                {
                    "ok": True,
                    "version": VERSION,
                    "contract": CONTRACT,
                    "policy": DESK_POLICY,
                    "at": datetime.now(timezone.utc).isoformat(),
                    "providers": list(OPENBB_PROVIDERS),
                    "schemas": SCHEMA_IDS,
                },
            )
            return
        if route == "/commands":
            self._send_json(
                200,
                {
                    "policy": DESK_POLICY,
                    "commands": [
                        {
                            "id": "health",
                            "label": "Health",
                            "description": "Worker liveness",
                        },
                        {
                            "id": "list_tables",
                            "label": "List tables",
                            "description": "Read-only table ids",
                        },
                    ]
                },
            )
            return
        self._send_json(404, {"error": "not found"})


def main() -> None:
    server = _LoopbackThreadingHTTPServer((HOST, PORT), Handler)
    print(f"pulse-worker listening http://{HOST}:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
