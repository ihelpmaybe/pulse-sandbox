"""Stdlib-only health + command list for desk workerClient smoke."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST = "127.0.0.1"
PORT = 8766
VERSION = "0.0.1"
CONTRACT = 1


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        return

    def _send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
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
                    "at": datetime.now(timezone.utc).isoformat(),
                    "providers": [],
                },
            )
            return
        if self.path == "/commands":
            self._send_json(
                200,
                {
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