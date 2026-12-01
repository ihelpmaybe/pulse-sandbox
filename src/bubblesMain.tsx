import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BubblesPage } from "./ui/BubblesPage";
import "./styles/bubbles.css";
import "./styles/pulse-home.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BubblesPage />
  </StrictMode>,
);
