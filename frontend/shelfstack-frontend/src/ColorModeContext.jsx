import React from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { createAppTheme } from "./theme";

const COLOR_MODE_KEY = "shelfstack-color-mode";
const ColorModeContext = React.createContext(null);

const getInitialMode = () => {
  try {
    return localStorage.getItem(COLOR_MODE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

export const ColorModeProvider = ({ children }) => {
  const [mode, setMode] = React.useState(getInitialMode);

  React.useEffect(() => {
    document.documentElement.dataset.colorMode = mode;
    document.documentElement.style.colorScheme = mode;

    try {
      localStorage.setItem(COLOR_MODE_KEY, mode);
    } catch {
      // The selected mode still applies for this session if storage is unavailable.
    }
  }, [mode]);

  const value = React.useMemo(
    () => ({
      mode,
      toggleMode: () =>
        setMode((currentMode) => (currentMode === "dark" ? "light" : "dark")),
    }),
    [mode],
  );
  const theme = React.useMemo(() => createAppTheme(mode), [mode]);

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
};

export const useColorMode = () => {
  const context = React.useContext(ColorModeContext);
  if (!context) {
    throw new Error("useColorMode must be used within ColorModeProvider.");
  }
  return context;
};
