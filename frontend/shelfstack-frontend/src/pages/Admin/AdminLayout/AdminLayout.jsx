import React from "react";
import { Box, Toolbar } from "@mui/material";
import { Outlet } from "react-router";
import AdminNavbar from "./AdminNavbar";
import AdminSidebar from "./AdminSidebar";

const drawerWidth = 260;

const AdminLayout = () => (
  <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
    <AdminNavbar />
    <AdminSidebar />
    <Box
      component="main"
      sx={{
        flexGrow: 1,
        width: { md: `calc(100% - ${drawerWidth}px)` },
        minHeight: "100vh",
      }}
    >
      <Toolbar />
      <Outlet />
    </Box>
  </Box>
);

export default AdminLayout;
