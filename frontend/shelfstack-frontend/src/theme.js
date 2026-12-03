import { createTheme } from "@mui/material/styles";

export const createAppTheme = (mode = "light") => {
  const darkMode = mode === "dark";
  return createTheme({
    palette: {
      mode,
      primary: darkMode
        ? {
            light: "#c5dec9",
            main: "#91b99a",
            dark: "#5c8b68",
            contrastText: "#142018",
          }
        : {
            light: "#e5eee5",
            main: "#356348",
            dark: "#234631",
            contrastText: "#fffdf8",
          },
      secondary: darkMode
        ? {
            light: "#f1d2b8",
            main: "#d18b5f",
            dark: "#a85c32",
            contrastText: "#211812",
          }
        : {
            light: "#f5e6d8",
            main: "#b76c3e",
            dark: "#874a2b",
            contrastText: "#fffdf8",
          },
      background: darkMode
        ? { default: "#171e19", paper: "#202a23" }
        : { default: "#f7f5ee", paper: "#fffaf0" },
      text: darkMode
        ? { primary: "#f0eee5", secondary: "#c5cabb" }
        : { primary: "#282b25", secondary: "#5f6058" },
      divider: darkMode ? "#465348" : "#ded8cb",
      action: darkMode
        ? {
            active: "#e5e9df",
            hover: "rgba(240, 238, 229, 0.08)",
            selected: "rgba(240, 238, 229, 0.14)",
            disabled: "rgba(240, 238, 229, 0.42)",
            disabledBackground: "#2a342c",
            disabledOpacity: 0.42,
            focus: "rgba(168, 207, 173, 0.2)",
          }
        : {
            active: "#282b25",
            hover: "rgba(40, 43, 37, 0.05)",
            selected: "rgba(53, 99, 72, 0.1)",
            disabled: "rgba(40, 43, 37, 0.42)",
            disabledBackground: "#f0ece2",
            disabledOpacity: 0.42,
            focus: "rgba(53, 99, 72, 0.18)",
          },
    },
    shape: {
      borderRadius: 14,
    },
    typography: {
      fontFamily:
        'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      button: {
        fontWeight: 700,
        textTransform: "none",
      },
    },
    components: {
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: darkMode ? "#202a23" : "#fffaf0",
            color: darkMode ? "#f0eee5" : "#282b25",
            boxShadow: darkMode
              ? "0 1px 0 rgba(0, 0, 0, .35)"
              : "0 1px 0 rgba(68, 58, 42, .1)",
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            border: darkMode ? "1px solid #39443a" : "1px solid #eee8dc",
            backgroundColor: darkMode ? "#202a23" : "#fffaf0",
            color: darkMode ? "#f0eee5" : "#282b25",
            backgroundImage: "none",
            boxShadow: darkMode
              ? "0 8px 24px rgba(0, 0, 0, .18)"
              : "0 8px 24px rgba(48, 42, 30, .06)",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            fontWeight: 700,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            fontWeight: 700,
            textTransform: "none",
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 3,
            borderRadius: "3px 3px 0 0",
          },
        },
        MuiPaper: {
          styleOverrides: {
            root: {
              color: darkMode ? "#f0eee5" : "#282b25",
              backgroundImage: "none",
            },
          },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              color: darkMode ? "#f0eee5" : "#282b25",
              backgroundColor: darkMode ? "#202a23" : "#fffaf0",
              "& .MuiOutlinedInput-notchedOutline": {
                borderColor: darkMode ? "#59685b" : "#bdb7aa",
              },
              "&:hover .MuiOutlinedInput-notchedOutline": {
                borderColor: darkMode ? "#91b99a" : "#356348",
              },
              "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                borderColor: darkMode ? "#a8cfad" : "#356348",
                borderWidth: 2,
              },
              "&.Mui-disabled": {
                backgroundColor: darkMode ? "#29342c" : "#f0ece2",
              },
            },
            input: {
              "&::placeholder": {
                color: darkMode ? "#b9c3b5" : "#68675e",
                opacity: 1,
              },
            },
          },
        },
        MuiInputLabel: {
          styleOverrides: {
            root: {
              color: darkMode ? "#c5cabb" : "#5f6058",
              "&.Mui-focused": {
                color: darkMode ? "#a8cfad" : "#356348",
              },
            },
          },
        },
        MuiFormHelperText: {
          styleOverrides: {
            root: {
              color: darkMode ? "#b9c3b5" : "#68675e",
            },
          },
        },
        MuiSelect: {
          styleOverrides: {
            icon: {
              color: darkMode ? "#c5cabb" : "#5f6058",
            },
          },
        },
        MuiMenuItem: {
          styleOverrides: {
            root: {
              "&.Mui-selected": {
                backgroundColor: darkMode
                  ? "rgba(168, 207, 173, 0.16)"
                  : "rgba(53, 99, 72, 0.1)",
              },
              "&.Mui-selected:hover": {
                backgroundColor: darkMode
                  ? "rgba(168, 207, 173, 0.24)"
                  : "rgba(53, 99, 72, 0.16)",
              },
            },
          },
        },
      },
    },
  });
};
