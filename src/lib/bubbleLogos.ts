/**
 * Bubble logo loader — no crossOrigin (CDN/local assets lack ACAO).
 * Canvas drawImage is fine; we never read pixels back.
 */
import { mapLimit, POLITE, politeFetch } from "./polite";

const dexLogoCache = new Map<string, string | null>();

/** DexScreener profile image for a Pulse token, or null. */
export async function fetchDexLogoUrl(
  tokenAddress: string,
): Promise<string | null> {
  const a = tokenAddress.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(a)) return null;
  if (dexLogoCache.has(a)) return dexLogoCache.get(a) ?? null;

  try {
    const res = await politeFetch(
      `https://api.dexscreener.com/latest/dex/tokens/${a}`,
      { signal: AbortSignal.timeout(8_000) },
    );
    if (!res.ok) {
      dexLogoCache.set(a, null);
      return null;
    }
    const body = (await res.json()) as {
      pairs?: {
        chainId?: string | number;
        info?: { imageUrl?: string };
        baseToken?: { address?: string };
      }[];
    };
    let best: string | null = null;
    for (const p of body.pairs ?? []) {
      const chain = String(p.chainId ?? "").toLowerCase();
      if (chain !== "pulsechain" && chain !== "369") continue;
      const base = (p.baseToken?.address ?? "").toLowerCase();
      if (base !== a) continue;
      const url = p.info?.imageUrl;
      if (url && /^https?:\/\//i.test(url)) {
        best = url;
        break;
      }
    }
    dexLogoCache.set(a, best);
    return best;
  } catch {
    dexLogoCache.set(a, null);
    return null;
  }
}

export async function fillMissingLogos<
  T extends { tokenAddress: string | null; imageUrl: string | null },
>(coins: T[]): Promise<T[]> {
  const need = coins.filter((c) => !c.imageUrl && c.tokenAddress);
  if (!need.length) return coins;

  const found = new Map<string, string>();
  await mapLimit(need, POLITE.dexConcurrency, async (c) => {
    const url = await fetchDexLogoUrl(c.tokenAddress!);
    if (url) found.set(c.tokenAddress!.toLowerCase(), url);
  });

  if (!found.size) return coins;
  return coins.map((c) => {
    if (c.imageUrl || !c.tokenAddress) return c;
    const url = found.get(c.tokenAddress.toLowerCase());
    return url ? { ...c, imageUrl: url } : c;
  });
}

type LogoEntry =
  | { state: "loading" }
  | { state: "ready"; img: HTMLImageElement }
  | { state: "fail" };

const cache = new Map<string, LogoEntry>();

/** Load an image for canvas. Never sets crossOrigin. */
export function getBubbleLogo(url: string | null | undefined): HTMLImageElement | null {
  if (!url) return null;
  const hit = cache.get(url);
  if (hit?.state === "ready") return hit.img;
  if (hit?.state === "loading" || hit?.state === "fail") return null;

  const img = new Image();
  cache.set(url, { state: "loading" });
  img.onload = () => {
    if (img.naturalWidth > 0) cache.set(url, { state: "ready", img });
    else cache.set(url, { state: "fail" });
  };
  img.onerror = () => cache.set(url, { state: "fail" });
  img.src = url;
  return null;
}

export function drawLetterLogo(
  ctx: CanvasRenderingContext2D,
  letter: string,
  x: number,
  y: number,
  r: number,
  tint: string,
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();
  ctx.strokeStyle = tint;
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.max(10, r * 1.1)}px Arial, sans-serif`;
  ctx.fillText((letter || "?").slice(0, 1).toUpperCase(), x, y + 1);
}
