import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Sort object keys recursively. Array order is part of the ABI fingerprint.
function canonicalJson(value) {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value !== null && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ":" + canonicalJson(value[key])
    ).join(",") + "}";
  }
  return JSON.stringify(value);
}

try {
  const expected = process.argv[2];
  if (process.argv.length !== 3 || !/^[a-f0-9]{64}$/i.test(expected ?? "")) {
    throw new Error("Supply the manifest SHA-256 digest (64 hex digits) and pipe the panel ABI JSON to stdin.");
  }
  const abi = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
  if (!Array.isArray(abi) || !abi.every(item => typeof item?.type === "string")) {
    throw new Error("Expected a JSON ABI array.");
  }
  const actual = createHash("sha256").update(canonicalJson(abi)).digest("hex");
  const matches = actual === expected.toLowerCase();
  console.log(`${matches ? "PASS" : "FAIL"} panel ABI SHA-256 ${actual}`);
  process.exitCode = matches ? 0 : 1;
} catch (error) {
  console.error("UNVERIFIED", error.message);
  process.exitCode = 2;
}
