"""Write taxCoin.ts and sandboxBadge.ts from solc --bin. Local helper."""
import subprocess
import pathlib

import os
import shutil

root = pathlib.Path(__file__).resolve().parents[1]
solc = os.environ.get("SOLC") or shutil.which("solc")
if not solc:
    raise SystemExit("solc not found — set SOLC or put solc on PATH")
out = subprocess.check_output(
    [
        solc,
        "--optimize",
        "--bin",
        str(root / "src/chain/TaxCoin.sol"),
        str(root / "src/chain/SandboxBadge.sol"),
    ],
    text=True,
)
bins = {}
name = None
for line in out.splitlines():
    if line.startswith("=======") and ":" in line:
        name = line.split(":")[-1].replace("=======", "").strip()
    elif name and line.strip().startswith("60"):
        bins[name] = line.strip()
        name = None
if "TaxCoin" not in bins or "SandboxBadge" not in bins:
    raise SystemExit(f"missing bins {list(bins)}")

(root / "src/chain/taxCoin.ts").write_text(
    "/** Creation bytecode for TaxCoin.sol (solc 0.5.13 --optimize). Supply is appended. */\n"
    'import { encodeAbiParameters, type Hex } from "viem";\n\n'
    f'const CREATION = "0x{bins["TaxCoin"]}" as Hex;\n\n'
    "export function taxCoinInitCode(supply: bigint): Hex {\n"
    '  const args = encodeAbiParameters([{ type: "uint256" }], [supply]);\n'
    "  return `${CREATION}${args.slice(2)}` as Hex;\n"
    "}\n",
    encoding="utf-8",
)
(root / "src/chain/sandboxBadge.ts").write_text(
    "/** Creation bytecode for SandboxBadge.sol (solc 0.5.13 --optimize). No constructor args. */\n"
    'import type { Hex } from "viem";\n\n'
    f'export const BADGE_CREATION = "0x{bins["SandboxBadge"]}" as Hex;\n',
    encoding="utf-8",
)
print("tax", len(bins["TaxCoin"]) // 2, "badge", len(bins["SandboxBadge"]) // 2)
