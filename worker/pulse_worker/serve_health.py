"""Stdlib-only health + command list for desk workerClient smoke."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlsplit

HOST = "127.0.0.1"
PORT = 8766
VERSION = "0.0.1"
CONTRACT = 1
DESK_POLICY = {"signing": "human-only", "canBroadcast": False}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        return

    def _send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        origin = self.headers.get("Origin", "")
        if self.path == "/health" and origin:
            try:
                desk = urlsplit(origin)
                if desk.scheme in {"http", "https"} and desk.hostname in {"localhost", "127.0.0.1", "::1"}:
                    self.send_header("Access-Control-Allow-Origin", origin)
                    self.send_header("Vary", "Origin")
            except ValueError:
                pass
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path == "/health":
            self._send_json(
                200,
                {
                    "ok": True,
                    "version": VERSION,
                    "contract": CONTRACT,
                    "policy": DESK_POLICY,
                    "at": datetime.now(timezone.utc).isoformat(),
                    "providers": [],
                },
            )
            return
        if self.path == "/commands":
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
    server = HTTPServer((HOST, PORT), Handler)
    print(f"pulse-worker listening http://{HOST}:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
