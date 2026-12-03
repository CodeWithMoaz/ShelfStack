import React from "react";
import {
  Avatar,
  Alert,
  Box,
  Divider,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  Tooltip,
  Typography,
} from "@mui/material";
import { Logout, MenuBook } from "@mui/icons-material";
import { alpha } from "@mui/material/styles";
import { useLocation, useNavigate } from "react-router";
import { adminNavigationItems } from "./AdminNavigationItems.jsx";
import {
  apiRequest,
  clearSession,
  getApiErrorMessage,
} from "../../../api/client";

const drawerWidth = 260;

const AdminSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [attention, setAttention] = React.useState({
    loans: false,
    reservations: false,
  });
  const [alertError, setAlertError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    let inFlight = false;

    const refreshAlerts = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const [pendingResult, readyResult] = await Promise.allSettled([
          apiRequest("/api/reservations/admin/search", {
            method: "POST",
            body: {
              statuses: ["PENDING"],
              page: 0,
              size: 100,
              sortBy: "reservedAt",
              sortDirection: "ASC",
            },
          }),
          apiRequest("/api/reservations/admin/search", {
            method: "POST",
            body: {
              statuses: ["AVAILABLE"],
              page: 0,
              size: 100,
              sortBy: "availableAt",
              sortDirection: "ASC",
            },
          }),
        ]);
        if (!active) return;

        const nextAttention = { loans: false, reservations: false };
        const errors = [];
        [
          [pendingResult, "reservations", "Pending reservation alerts"],
          [readyResult, "loans", "Ready-for-pickup alerts"],
        ].forEach(([result, key, label]) => {
          if (result.status === "fulfilled") {
            if (!Array.isArray(result.value?.content)) {
              errors.push(`${label} could not be loaded.`);
            } else {
              nextAttention[key] =
                (Number(result.value.totalElements) ||
                  result.value.content.length) > 0;
            }
          } else {
            errors.push(
              getApiErrorMessage(result.reason, `${label} could not be loaded.`),
            );
          }
        });
        setAttention(nextAttention);
        setAlertError(errors.join(" "));
      } finally {
        inFlight = false;
      }
    };

    refreshAlerts();
    const intervalId = window.setInterval(refreshAlerts, 3000);
    window.addEventListener("focus", refreshAlerts);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshAlerts);
    };
  }, []);

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  return (
    <Box
      component="nav"
      sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
    >
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: drawerWidth,
            border: "none",
          },
        }}
        open
      >
        <Box
          sx={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            color: "white",
            background: "linear-gradient(180deg, #203b2c 0%, #14271d 100%)",
          }}
        >
          <Box sx={{ p: 2.5, display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar
              sx={{
                width: 48,
                height: 48,
                background: "linear-gradient(135deg, #568365 0%, #b76c3e 100%)",
              }}
            >
              <MenuBook />
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                ShelfStack
              </Typography>
              <Typography
                variant="caption"
                sx={{ opacity: 0.7, letterSpacing: 1, textTransform: "uppercase" }}
              >
                Admin console
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ borderColor: "rgba(255,255,255,.1)", mx: 2 }} />

          <List sx={{ py: 2 }}>
            {adminNavigationItems.map((item) => {
              const active = location.pathname === item.path;
              const hasAttention = Boolean(attention[item.title.toLowerCase()]);
              return (
                <ListItem key={item.path} sx={{ py: 0.4, px: 1 }}>
                  <Tooltip
                    title={
                      alertError
                        ? `${item.description}. ${alertError}`
                        : item.description
                    }
                    placement="right"
                  >
                    <ListItemButton
                      onClick={() => navigate(item.path)}
                      selected={active}
                      sx={{
                        borderRadius: 2.5,
                        py: 1.5,
                        px: 2,
                        color: active ? "#fff" : "rgba(255,255,255,.75)",
                        bgcolor: active
                          ? "rgba(99,102,241,.22)"
                          : "transparent",
                        border: active
                          ? "1px solid rgba(129,140,248,.3)"
                          : "1px solid transparent",
                        "&.Mui-selected": {
                          bgcolor: "rgba(99,102,241,.22)",
                          color: "#fff",
                        },
                        "&:hover": {
                          bgcolor: active
                            ? alpha("#568365", 0.32)
                            : "rgba(255,255,255,.06)",
                          transform: "translateX(4px)",
                        },
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 44,
                          color: active ? "#9fc2a8" : "rgba(255,255,255,.65)",
                        }}
                      >
                        {item.icon}
                      </ListItemIcon>
                      <Box
                        sx={{
                          display: "flex",
                          flex: 1,
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {item.title}
                        </Typography>
                        {hasAttention && (
                          <Box
                            component="span"
                            role="status"
                            aria-label={`${item.title} needs attention`}
                            sx={{
                              width: 9,
                              height: 9,
                              ml: 1,
                              flexShrink: 0,
                              borderRadius: "50%",
                              bgcolor: "#fb7185",
                              boxShadow: "0 0 0 4px rgba(251,113,133,.18)",
                            }}
                          />
                        )}
                      </Box>
                    </ListItemButton>
                  </Tooltip>
                </ListItem>
              );
            })}
          </List>
          {alertError && (
            <Alert severity="warning" sx={{ mx: 2, mt: 1, fontSize: 12 }}>
              {alertError}
            </Alert>
          )}

          <Box sx={{ mt: "auto", p: 2 }}>
            <ListItemButton
              onClick={handleLogout}
              sx={{
                borderRadius: 2.5,
                py: 1.5,
                px: 2,
                color: "#fca5a5",
                border: "1px solid rgba(239,68,68,.2)",
                bgcolor: "rgba(239,68,68,.1)",
                "&:hover": { bgcolor: "rgba(239,68,68,.2)" },
              }}
            >
              <ListItemIcon sx={{ minWidth: 44, color: "#f87171" }}>
                <Logout />
              </ListItemIcon>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                Logout
              </Typography>
            </ListItemButton>
            <Typography variant="caption" sx={{ display: "block", mt: 2, color: "gray" }}>
              © 2026 ShelfStack Admin
            </Typography>
          </Box>
        </Box>
      </Drawer>
    </Box>
  );
};

export default AdminSidebar;
