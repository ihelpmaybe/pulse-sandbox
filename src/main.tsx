import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { SharedWalkPreview } from "./ui/SharedWalkPreview";
import { BootErrorBoundary } from "./BootError";
import { DeskProvider } from "./desk/DeskContext";
import { registerSw } from "./registerSw";
import "./styles/index.css";

registerSw();

function paintMissingRoot() {
  document.documentElement.style.background = "#000";
  document.body.style.background = "#000";
  document.body.style.color = "#e8ecf4";
  document.body.style.margin = "0";
  document.body.style.fontFamily =
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
  document.body.innerHTML =
    '<div class="boot-fail" style="min-height:100vh;padding:32px 28px;background:#000;color:#e8ecf4" role="alert">' +
    "<h1 style='font-size:20px;margin:0 0 8px'>Pulse Sandbox broke</h1>" +
    "<p style='color:#8b93a7'>#root missing from index.html.</p>" +
    "</div>";
}

const rootEl = document.getElementById("root");
if (!rootEl) {
  paintMissingRoot();
} else {
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <BootErrorBoundary>
          {new URLSearchParams(window.location.search).get("view") === "walk" ? <SharedWalkPreview /> : <DeskProvider>
            <App />
          </DeskProvider>}
        </BootErrorBoundary>
      </StrictMode>,
    );
  } catch (e) {
    const msg = e instanceof Error ? e.stack || e.message : String(e);
    const paint = (window as unknown as { __pulsePaintFail?: (t: string, d: string) => void })
      .__pulsePaintFail;
    if (paint) paint("Pulse Sandbox broke", msg);
    else {
      rootEl.innerHTML =
        '<div class="boot-fail" style="min-height:100vh;padding:32px 28px;background:#000;color:#e8ecf4" role="alert">' +
        "<h1 style='font-size:20px;margin:0 0 8px'>Pulse Sandbox broke</h1>" +
        "<pre style='padding:14px;background:#0c0e12;border:1px solid #2a3140;border-radius:6px;white-space:pre-wrap'></pre>" +
        "</div>";
      const pre = rootEl.querySelector("pre");
      if (pre) pre.textContent = msg;
    }
  }
}
