
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import AppProviders from "./app/providers";
import "./styles/global.css";
import "./styles/theme-utilities-named.css";
import "./styles/theme-utilities.css";
import "./styles/theme.css";
import "./styles/mobile-workspace.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>
);
