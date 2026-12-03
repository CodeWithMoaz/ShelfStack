import { Box, Drawer } from "@mui/material";
import React from "react";
import SidebarDrawer from "./SidebarDrawer";
import useSidebarAlerts from "./useSidebarAlerts";
import { NAVBAR_HEIGHT, SIDEBAR_WIDTH } from "./util";

const UserSidebar = ({ mobileOpen = false, onClose }) => {
  const { attention, alertError } = useSidebarAlerts();

  return (
    <Box
      component="aside"
      id="user-sidebar"
      aria-label="Sidebar"
      sx={{ width: { md: SIDEBAR_WIDTH }, flexShrink: { md: 0 } }}
    >
      {/* Mobile drawer: slides in under the navbar so the menu button stays
          visible and can close it again. */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiBackdrop-root": {
            backgroundColor: "rgba(2, 6, 23, 0.55)",
            backdropFilter: "blur(3px)",
          },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: "min(300px, 85vw)",
            top: NAVBAR_HEIGHT.xs,
            height: `calc(100% - ${NAVBAR_HEIGHT.xs}px)`,
            border: "none",
            borderTopRightRadius: 24,
            overflow: "hidden",
            boxShadow: "0 24px 60px rgba(2, 6, 23, 0.5)",
          },
        }}
      >
        <SidebarDrawer
          variant="mobile"
          attention={attention}
          alertError={alertError}
          onNavigate={onClose}
        />
      </Drawer>

      {/* Desktop drawer */}
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", md: "block" },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: SIDEBAR_WIDTH,
            border: "none",
            overflow: "hidden",
          },
        }}
      >
        <SidebarDrawer attention={attention} alertError={alertError} />
      </Drawer>
    </Box>
  );
};

export default UserSidebar;
