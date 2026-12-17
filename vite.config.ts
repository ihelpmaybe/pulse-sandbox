import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { pulseRpcProxy } from "./vite-rpc-proxy";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => ({
  /* Relative assets so zip / GitHub Pages / nested paths all boot. */
  base: "./",
  plugins: [react(), pulseRpcProxy()],
  resolve: {
    // @trezor/connect-web pulls Node `events` — point at the npm browser build.
    alias: {
      ...(command === "serve" && {
        "./localShelfRows": path.resolve(root, "src/modules/localShelfRows.dev.ts"),
      }),
      events: path.resolve(root, "node_modules/events/events.js"),
    },
  },
  optimizeDeps: {
    include: ["events", "@trezor/connect-web"],
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(root, "index.html"),
        tape: path.resolve(root, "tape.html"),
        bubbles: path.resolve(root, "bubbles.html"),
      },
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          const normalized = id.replace(/\\/g, "/");
          if (
            normalized.includes("/node_modules/react/") ||
            normalized.includes("/node_modules/react-dom/") ||
            normalized.includes("/node_modules/scheduler/")
          ) {
            return "vendor-react";
          }
          if (
            normalized.includes("/node_modules/@xyflow/") ||
            normalized.includes("/node_modules/d3-") ||
            normalized.includes("/node_modules/zustand/")
          ) {
            return "vendor-xyflow";
          }
          if (
            (normalized.includes("/node_modules/viem/_esm/chains/") ||
              normalized.includes("/node_modules/viem/chains/")) &&
            !normalized.endsWith("/chains/definitions/pulsechain.js")
          ) {
            return "vendor-viem-chains";
          }
          if (
            normalized.includes("/node_modules/viem/") ||
            normalized.includes("/node_modules/abitype/") ||
            normalized.includes("/node_modules/@noble/") ||
            normalized.includes("/node_modules/@scure/") ||
            normalized.includes("/node_modules/ox/")
          ) {
            return "vendor-viem";
          }
          if (normalized.includes("/node_modules/lightweight-charts/")) {
            return "vendor-charts";
          }
          if (
            normalized.includes("/node_modules/@trezor/") ||
            normalized.includes("/node_modules/events/")
          ) {
            return "vendor-trezor";
          }
          return undefined;
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5179,
    strictPort: true,
    watch: {
      /* Packed zips live here. Watching them crashes Vite with EBUSY on Windows. */
      ignored: ["**/release/**"],
    },
    proxy: {
      "/tape-dex": {
        target: "https://api.dexscreener.com",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/tape-dex/, ""),
      },
      "/tape-gecko": {
        target: "https://api.geckoterminal.com",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/tape-gecko/, ""),
      },
      "/hexchart-api": {
        target: "https://charts.cointrader.pro",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/hexchart-api/, ""),
      },
      "/worker-api": {
        target: "http://127.0.0.1:8766",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/worker-api/, ""),
      },
    },
  },
  /* preview must match server proxies — zip / vite preview parity with serve-desk */
  preview: {
    host: "127.0.0.1",
    port: 5179,
    strictPort: true,
    proxy: {
      "/tape-dex": {
        target: "https://api.dexscreener.com",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/tape-dex/, ""),
      },
      "/tape-gecko": {
        target: "https://api.geckoterminal.com",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/tape-gecko/, ""),
      },
      "/hexchart-api": {
        target: "https://charts.cointrader.pro",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/hexchart-api/, ""),
      },
      "/worker-api": {
        target: "http://127.0.0.1:8766",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/worker-api/, ""),
      },
    },
  },
}));
