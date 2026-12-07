# Report & export schemas (E3)

Versioned JSON Schema slices for desk ↔ worker ↔ MCP. Bump filenames when shape changes.

| File | Slice |
|------|--------|
| `walk-pack-v1.schema.json` | Walk + optional data envelope |
| `provenance-v1.schema.json` | Shared provenance block (E2) |
| `desk-snapshot-v1.schema.json` | Desk persist strip (no secrets) |
| `portfolio-report-v1.schema.json` | Portfolio JSON, CSV and Markdown files in the report bundle |
| `desk-position-v1.schema.json` | Unified position row (HEX / CDP / LP / farm plugs) |
| `module-manifest-v1.schema.json` | Built-in and third-party module manifests exported from the shelf audit |

Hash packs before trust (G2). See `src/lib/packHash.ts`.
