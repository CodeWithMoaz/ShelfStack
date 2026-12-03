import React from "react";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { HashRouter } from "react-router";
import { ColorModeProvider } from "./ColorModeContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ColorModeProvider>
      <HashRouter>
        <App />
      </HashRouter>
    </ColorModeProvider>
  </StrictMode>,
);
