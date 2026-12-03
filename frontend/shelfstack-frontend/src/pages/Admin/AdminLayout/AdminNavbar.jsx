import React from "react";
import {
  Alert,
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from "@mui/material";
import { NotificationsActive, WarningAmber } from "@mui/icons-material";
import { useLocation, useNavigate } from "react-router";
import { adminNavigationItems } from "./AdminNavigationItems.jsx";
import ColorModeToggle from "../../../ColorModeToggle";
import {
  apiRequest,
  getApiErrorMessage,
  readSessionUser,
} from "../../../api/client";

const drawerWidth = 260;

const AdminNavbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPage = adminNavigationItems.find(
    (item) => item.path === location.pathname,
  );
  const admin = readSessionUser();
  const [overdueFines, setOverdueFines] = React.useState([]);
  const [notificationError, setNotificationError] = React.useState("");
  const [notificationAnchor, setNotificationAnchor] = React.useState(null);

  React.useEffect(() => {
    let active = true;
    let inFlight = false;

    const refreshOverdueFines = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const result = await apiRequest("/api/fines/admin/overdue");
        if (!Array.isArray(result)) {
          throw new Error("The server returned invalid overdue fine alerts.");
        }
        if (active) {
          setOverdueFines(result);
          setNotificationError("");
        }
      } catch (requestError) {
        if (active) {
          setNotificationError(
            getApiErrorMessage(
              requestError,
              "Could not load overdue fine alerts.",
            ),
          );
        }
      } finally {
        inFlight = false;
      }
    };

    refreshOverdueFines();
    const intervalId = window.setInterval(refreshOverdueFines, 3000);
    window.addEventListener("focus", refreshOverdueFines);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshOverdueFines);
    };
  }, []);

  const overdueUsers = Object.values(
    overdueFines.reduce((users, fine) => {
      const key = String(fine.userId);
      if (!users[key]) {
        users[key] = {
          id: fine.userId,
          name: fine.userName || fine.userEmail || "Library member",
          email: fine.userEmail || "",
          fineCount: 0,
          earliestDueDate: fine.dueDate,
        };
      }
      users[key].fineCount += 1;
      if (fine.dueDate && fine.dueDate < users[key].earliestDueDate) {
        users[key].earliestDueDate = fine.dueDate;
      }
      return users;
    }, {}),
  );
  const openOverdueUser = (userId) => {
    setNotificationAnchor(null);
    navigate(`/admin/users?overdue=true&userId=${userId}`);
  };

  return (
    <AppBar
      position="fixed"
      sx={{
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        bgcolor: "background.paper",
        color: "text.primary",
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Toolbar sx={{ minHeight: { xs: 68, md: 78 }, px: { xs: 2, md: 4 } }}>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            variant="overline"
            sx={{
              display: "block",
              lineHeight: 1.1,
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1.8,
              color: "primary.main",
            }}
          >
            ShelfStack · Admin studio
          </Typography>
          <Typography
            variant="h6"
            noWrap
            sx={{
              mt: 0.4,
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontWeight: 700,
            }}
          >
            {currentPage?.title || "Dashboard"}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 2 } }}>
          <IconButton
            aria-label={`Overdue fine alerts${overdueUsers.length ? `, ${overdueUsers.length} members` : ""}`}
            aria-controls={notificationAnchor ? "admin-overdue-alerts" : undefined}
            aria-haspopup="true"
            aria-expanded={Boolean(notificationAnchor)}
            onClick={(event) => setNotificationAnchor(event.currentTarget)}
            color="inherit"
          >
            <Badge badgeContent={overdueUsers.length} color="error">
              <NotificationsActive />
            </Badge>
          </IconButton>
          <Menu
            id="admin-overdue-alerts"
            anchorEl={notificationAnchor}
            open={Boolean(notificationAnchor)}
            onClose={() => setNotificationAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{
              paper: {
                sx: {
                  mt: 1.5,
                  width: { xs: "calc(100vw - 32px)", sm: 390 },
                  maxWidth: 390,
                  maxHeight: 470,
                  borderRadius: 3,
                  boxShadow: "0 12px 32px rgba(15, 23, 42, .18)",
                },
              },
            }}
          >
            <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid", borderColor: "divider" }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                Fine payment overdue
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Members past the 7-day payment deadline
              </Typography>
            </Box>
            {notificationError && (
              <Alert severity="warning" sx={{ m: 1.5 }}>
                {notificationError}
              </Alert>
            )}
            {overdueUsers.length === 0 ? (
              <Box sx={{ px: 2, py: 3, textAlign: "center" }}>
                <NotificationsActive sx={{ color: "text.disabled", mb: 0.5 }} />
                <Typography variant="body2" color="text.secondary">
                  No members currently need an overdue-fine review.
                </Typography>
              </Box>
            ) : (
              overdueUsers.map((user) => (
                <MenuItem
                  key={user.id}
                  onClick={() => openOverdueUser(user.id)}
                  sx={{ alignItems: "flex-start", whiteSpace: "normal", py: 1.5 }}
                >
                  <WarningAmber sx={{ mt: 0.3, mr: 1.5, color: "error.main" }} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>
                      {user.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {user.email} · {user.fineCount} overdue{" "}
                      {user.fineCount === 1 ? "fine" : "fines"}
                    </Typography>
                  </Box>
                </MenuItem>
              ))
            )}
            {overdueUsers.length > 0 && (
              <Box sx={{ p: 1.5, borderTop: "1px solid", borderColor: "divider" }}>
                <Button
                  fullWidth
                  variant="contained"
                  color="error"
                  onClick={() => {
                    setNotificationAnchor(null);
                    navigate("/admin/users?overdue=true");
                  }}
                  sx={{ textTransform: "none", fontWeight: 800 }}
                >
                  Review overdue accounts
                </Button>
              </Box>
            )}
          </Menu>
          <ColorModeToggle />
          <Box
            sx={{
              pl: { xs: 0, sm: 1.5 },
              borderLeft: { xs: "none", sm: "1px solid" },
              borderColor: "divider",
              textAlign: "right",
              display: { xs: "none", sm: "block" },
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {admin?.fullName || "Library Admin"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {admin?.email || ""}
            </Typography>
          </Box>
          <Avatar
            sx={{
              width: 38,
              height: 38,
              fontSize: 16,
              fontWeight: 700,
              bgcolor: "primary.main",
            }}
          >
            A
          </Avatar>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default AdminNavbar;
