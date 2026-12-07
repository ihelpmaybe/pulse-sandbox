"""worker-table-v1 shape checks — HTTP + MCP share one envelope (C + E spine)."""
from __future__ import annotations

from typing import Any

WORKER_TABLE_SCHEMA_ID = "worker-table-v1"


class WorkerTableContractError(ValueError):
    pass


def validate_worker_table(table: object) -> dict[str, Any]:
    if not isinstance(table, dict):
        raise WorkerTableContractError("table must be an object")
    for key in ("id", "title", "columns", "rows"):
        if key not in table:
            raise WorkerTableContractError(f"missing {key}")
    if not isinstance(table["id"], str) or not table["id"].strip():
        raise WorkerTableContractError("id must be a non-empty string")
    if not isinstance(table["title"], str):
        raise WorkerTableContractError("title must be a string")
    columns = table["columns"]
    if not isinstance(columns, list):
        raise WorkerTableContractError("columns must be an array")
    for col in columns:
        if not isinstance(col, dict):
            raise WorkerTableContractError("column must be an object")
        if not isinstance(col.get("key"), str) or not isinstance(col.get("label"), str):
            raise WorkerTableContractError("column key and label must be strings")
    rows = table["rows"]
    if not isinstance(rows, list):
        raise WorkerTableContractError("rows must be an array")
    for row in rows:
        if not isinstance(row, dict):
            raise WorkerTableContractError("row must be an object")
    prov = table.get("provenance")
    if prov is not None:
        if not isinstance(prov, dict):
            raise WorkerTableContractError("provenance must be an object")
        sources = prov.get("sources")
        if sources is not None and (
            not isinstance(sources, list)
            or any(not isinstance(s, str) for s in sources)
        ):
            raise WorkerTableContractError("provenance.sources must be string array")
    return table


def worker_table_envelope(table: dict[str, Any]) -> dict[str, Any]:
    """Attach schema id — same contract desk export / OpenBB MCP consumers expect."""
    validated = validate_worker_table(table)
    return {**validated, "schemaId": WORKER_TABLE_SCHEMA_ID}