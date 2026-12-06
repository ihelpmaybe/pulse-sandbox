import { readFileSync } from "node:fs";
import { fetchContractFace } from "../src/chain/abiFace";
import { POLITE } from "../src/lib/polite";

const address: string = JSON.parse(readFileSync(0, "utf8"));
const face = await fetchContractFace(address);
process.stdout.write(JSON.stringify({ face, ttlSeconds: POLITE.blockscoutTtlMs / 1000 }));
