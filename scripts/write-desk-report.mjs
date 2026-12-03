import { open, realpath } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const directory = fileURLToPath(new URL("../reports", import.meta.url));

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
    await file.writeFile(markdown, "utf8");
  } finally {
    await file.close();
  }
  return name;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    bytes += chunk.length;
    if (bytes > 1024 * 1024) throw new Error("Report exceeds 1 MiB.");
    chunks.push(chunk);
  }
  console.log(await writeDeskReport(process.argv[2], Buffer.concat(chunks).toString("utf8")));
}
