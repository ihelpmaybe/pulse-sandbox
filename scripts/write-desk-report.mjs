import { open, readFile, realpath } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const directory = fileURLToPath(new URL("../reports", import.meta.url));

const templates = new Map([
  ["portfolio", ["Portfolio", "Wallets and assets", "Balances and valuation sources"]],
  ["hex-stakes", ["HEX stakes", "Stake IDs and owners", "Principal, shares and maturity"]],
  ["vault-loan", ["Vault and loan health", "Collateral and debt", "Health factors and price sources"]],
  ["fee-corridor", ["Fee corridor", "Route and quote timestamps", "Gas and per-hop fees"]],
  ["walk-audit", ["Walk audit", "Steps and permissions", "Findings and evidence"]],
]);

function markdownLabel(value) {
  return value.replace(/\s+/gu, " ").trim().replace(/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/g, "\\$&");
}

function protocolSection(schema) {
  if (!schema || schema.type !== "object" || !schema.properties ||
      typeof schema.properties !== "object" || Array.isArray(schema.properties) ||
      !Object.keys(schema.properties).length) {
    throw new Error("The protocol schema must describe an object with named properties.");
  }
  const title = typeof schema.title === "string" && schema.title.trim()
    ? markdownLabel(schema.title) : "Community protocol";
  const fields = Object.entries(schema.properties).map(([name, field]) => {
    const label = typeof field?.title === "string" && field.title.trim() ? field.title : name;
    return "- " + markdownLabel(label) + ": [enter observation]";
  });
  return "## " + title + "\n\n" + fields.join("\n");
}

function renderTemplate(id, extraSections = [], packHash = "[enter hash if available]") {
  const template = templates.get(id);
  if (!template) throw new Error("Choose a report template: " + [...templates.keys()].join(", "));
  const [title, ...sections] = template;
  return [
    "# " + title,
    "## Provenance\n\n- Source: [enter source]\n- Observed at (UTC): [enter time]\n- Chain ID: [enter chain]\n- Pack hash: " + packHash,
    ...sections.map(section => "## " + section + "\n\n[Enter observations from the source.]"),
    ...extraSections,
  ].join("\n\n") + "\n";
}

export async function writeDeskReport(name, markdown) {
  if (typeof name !== "string" || !/^[a-z0-9][a-z0-9_-]{0,79}\.md$/i.test(name) ||
      /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./i.test(name)) {
    throw new Error("Use a Markdown filename with letters, digits, underscores or hyphens.");
  }
  if (typeof markdown !== "string" || Buffer.byteLength(markdown) > 1024 * 1024) {
    throw new Error("Reports must contain at most 1 MiB of Markdown.");
  }
  if (await realpath(directory) !== directory) throw new Error("Reports directory was redirected.");
  const file = await open(join(directory, name), "wx", 0o600);
  try {
    await file.writeFile(
      "> Tools & data, not investment advice. AI can be wrong. Audit the source pack before relying on this report.\n\n" + markdown,
      "utf8",
    );
  } finally {
    await file.close();
  }
  return name;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv[2] === "--template") {
    const options = process.argv.slice(5);
    const files = new Map();
    for (let i = 0; i < options.length; i += 2) {
      const flag = options[i];
      if (!["--pack", "--protocol-schema"].includes(flag) || files.has(flag) || !options[i + 1] || options[i + 1].startsWith("--")) {
        throw new Error("Supply each of --pack and --protocol-schema at most once with a local JSON filename.");
      }
      files.set(flag, options[i + 1]);
    }
    const sections = files.has("--protocol-schema")
      ? [protocolSection(JSON.parse(await readFile(files.get("--protocol-schema"), "utf8")))] : [];
    let packHash;
    if (files.has("--pack")) {
      const bytes = await readFile(files.get("--pack"));
      JSON.parse(bytes.toString("utf8"));
      packHash = "sha256:" + createHash("sha256").update(bytes).digest("hex");
    }
    console.log(await writeDeskReport(process.argv[4], renderTemplate(process.argv[3], sections, packHash)));
  } else {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of process.stdin) {
      bytes += chunk.length;
      if (bytes > 1024 * 1024) throw new Error("Report exceeds 1 MiB.");
      chunks.push(chunk);
    }
    console.log(await writeDeskReport(process.argv[2], Buffer.concat(chunks).toString("utf8")));
  }
}
