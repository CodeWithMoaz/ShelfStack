import React from "react";
import { Box, Toolbar, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Outlet, useLocation } from "react-router";
import UserSidebar from "./UserSidebar";
import Navbar from "./Navbar";
import { NAVBAR_HEIGHT, SIDEBAR_WIDTH } from "./util";

const UserLayout = () => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // The menu button toggles: tap once to open, tap again to close.
  const handleDrawerToggle = React.useCallback(
    () => setMobileOpen((open) => !open),
    [],
  );
  const handleDrawerClose = React.useCallback(() => setMobileOpen(false), []);

  // Close after navigating, or when the screen grows to desktop size.
  React.useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, isDesktop]);

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100dvh",
        bgcolor: "background.default",
      }}
    >
      <Navbar mobileOpen={mobileOpen} handleDrawerToggle={handleDrawerToggle} />

      <UserSidebar mobileOpen={mobileOpen} onClose={handleDrawerClose} />

      {/* Pages render their own <main>, so this is a plain container. */}
      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: { md: `calc(100% - ${SIDEBAR_WIDTH}px)` },
          minHeight: "100dvh",
        }}
      >
        {/* Spacer matches the fixed navbar height exactly */}
        <Toolbar sx={{ minHeight: NAVBAR_HEIGHT }} />
        <Outlet />
      </Box>
    </Box>
  );
};

export default UserLayout;
