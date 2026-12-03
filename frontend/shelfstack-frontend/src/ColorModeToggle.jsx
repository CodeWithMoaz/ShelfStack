import React from "react";
import { DarkModeOutlined, LightModeOutlined } from "@mui/icons-material";
import { IconButton, Tooltip } from "@mui/material";
import { useColorMode } from "./ColorModeContext";

const ColorModeToggle = () => {
  const { mode, toggleMode } = useColorMode();
  const nextMode = mode === "dark" ? "light" : "dark";

  return (
    <Tooltip title={`Switch to ${nextMode} mode`}>
      <IconButton
        onClick={toggleMode}
        aria-label={`Switch to ${nextMode} mode`}
        aria-pressed={mode === "dark"}
        color="inherit"
        sx={{
          width: 42,
          height: 42,
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "action.hover",
          "&:hover": { bgcolor: "action.selected", transform: "rotate(-8deg)" },
        }}
      >
        {mode === "dark" ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  );
};

export default ColorModeToggle;
