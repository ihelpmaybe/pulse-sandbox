# Report & export schemas (E3)

Versioned JSON Schema slices for desk ↔ worker ↔ MCP. Bump filenames when shape changes.

| File | Slice |
|------|--------|
| `walk-pack-v1.schema.json` | Walk + optional data envelope |
| `provenance-v1.schema.json` | Shared provenance block (E2) |
| `desk-snapshot-v1.schema.json` | Desk persist strip (no secrets) |

Hash packs before trust (G2). See `src/lib/packHash.ts`.