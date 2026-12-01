import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PulseHome } from "./ui/PulseHome";
import "./styles/tape.css";
import "./styles/pulse-home.css";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <PulseHome />
    </StrictMode>,
  );
}
