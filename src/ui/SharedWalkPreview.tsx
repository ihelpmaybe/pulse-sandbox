import { useEffect, useState } from "react";
import type { WalkPackV1 } from "../modules/walkPack";
import { readWalkPreview } from "../modules/walkPackCode";
import { stashWalkForDeskExpand } from "../desk/pendingWalkExpand";
import { WalkPackPosterFromV1 } from "./WalkPackPoster";

export function SharedWalkPreview() {
  const [result, setResult] = useState<WalkPackV1 | string | null>(null);
  useEffect(() => {
    let revision = 0;
    async function load() {
      const request = ++revision;
      setResult(null);
      try {
        const code = window.location.hash.slice(1);
        if (!code.startsWith("walk1.")) throw new Error("This link is missing a walk code.");
        const pack = await readWalkPreview(code);
        if (revision === request) setResult(pack);
      } catch (error) {
        if (revision === request) setResult(error instanceof Error ? error.message : "Could not read this walk.");
      }
    }
    void load();
    window.addEventListener("hashchange", load);
    return () => {
      revision++;
      window.removeEventListener("hashchange", load);
    };
  }, []);
  return (
    <main className="shared-walk-preview">
      <h1>Walk preview</h1>
      {result === null ? <p role="status">Reading walk…</p>
        : typeof result === "string" ? <p role="alert">{result}</p>
        : <WalkPackPosterFromV1
            pack={result}
            defaultOpen
            onExpandOnDesk={() => {
              stashWalkForDeskExpand(result);
              window.location.assign(window.location.pathname || "./");
            }}
          />}
      <a href={window.location.pathname}>Open Pulse Sandbox desk</a>
    </main>
  );
}
