import {
  Alert,
  AppBar,
  Badge,
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Snackbar,
  Toolbar,
  Typography,
} from "@mui/material";
import React from "react";
import MenuIcon from "@mui/icons-material/Menu";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import { navigationItems } from "./NavigationItems";
import { isActive } from "./util";
import { useLocation, useNavigate } from "react-router";
import ProfileMenu from "./ProfileMenu";
import ColorModeToggle from "../../ColorModeToggle";
import {
  apiRequest,
  getApiErrorMessage,
  readSessionUser,
} from "../../api/client";

const readStoredValue = (key, fallback) => {
  const value = localStorage.getItem(key);
  return value ? JSON.parse(value) : fallback;
};

const loadStoredNotifications = (userId) => {
  if (!userId) return { notifications: [], error: "" };

  try {
    const notifications = readStoredValue(
      `shelfstack-notifications-${userId}`,
      [],
    );
    if (!Array.isArray(notifications)) {
      throw new Error("Saved notifications have an invalid format.");
    }
    return { notifications, error: "" };
  } catch (error) {
    return {
      notifications: [],
      error: getApiErrorMessage(error, "Could not load saved notifications."),
    };
  }
};

const formatPickupDate = (date) =>
  date
    ? new Date(date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })
    : "soon";

const drawerWidth = 260;
const Navbar = ({ handleDrawerToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPage = navigationItems.find((item) =>
    isActive(item.path, location),
  );
  const [user, setUser] = React.useState(() => readSessionUser());
  const [initialNotificationState] = React.useState(() =>
    loadStoredNotifications(readSessionUser()?.id),
  );
  const [notifications, setNotifications] = React.useState(
    initialNotificationState.notifications,
  );
  const [notificationError, setNotificationError] = React.useState(
    initialNotificationState.error,
  );
  const [notificationAnchor, setNotificationAnchor] = React.useState(null);
  const [latestNotification, setLatestNotification] = React.useState(null);
  const notificationsRef = React.useRef(initialNotificationState.notifications);
  const activeUserId = React.useRef(user?.id);
  const pollInFlight = React.useRef(false);

  React.useEffect(() => {
    const refreshUser = () => {
      const nextUser = readSessionUser();
      setUser(nextUser);
      if (nextUser?.id !== activeUserId.current) {
        activeUserId.current = nextUser?.id;
        const nextNotificationState = loadStoredNotifications(nextUser?.id);
        notificationsRef.current = nextNotificationState.notifications;
        setNotifications(nextNotificationState.notifications);
        setNotificationError(nextNotificationState.error);
      }
    };
    window.addEventListener("shelfstack-session-updated", refreshUser);
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener("shelfstack-session-updated", refreshUser);
      window.removeEventListener("storage", refreshUser);
    };
  }, []);

  React.useEffect(() => {
    const userId = user?.id;
    if (!userId) {
      notificationsRef.current = [];
      return undefined;
    }

    const notificationsKey = `shelfstack-notifications-${userId}`;
    const wishlistSnapshotKey = `shelfstack-wishlist-availability-${userId}`;
    let active = true;

    const pollNotifications = async () => {
      if (pollInFlight.current) return;
      pollInFlight.current = true;
      try {
        const [reservationResult, wishlistResult] = await Promise.allSettled([
          apiRequest(
            "/api/reservations/my?activeOnly=true&page=0&size=100&sortBy=reservedAt&sortDirection=DESC",
          ),
          apiRequest("/api/wishlist/my-wishlist?page=0&size=100"),
        ]);
        if (!active) return;

        const existing = notificationsRef.current;
        const existingIds = new Set(existing.map((item) => item.id));
        const newNotifications = [];
        const errors = [];

        if (reservationResult.status === "fulfilled") {
          if (!Array.isArray(reservationResult.value?.content)) {
            errors.push(
              "The server returned invalid reservation notification data.",
            );
          } else {
            reservationResult.value.content
              .filter((reservation) => reservation.status === "AVAILABLE")
              .forEach((reservation) => {
                const id = `reservation-ready:${reservation.id}`;
                if (existingIds.has(id)) return;
                newNotifications.push({
                  id,
                  title: "Your reservation is ready",
                  message: `${reservation.bookTitle} is ready for pickup${
                    reservation.availableUntil
                      ? ` by ${formatPickupDate(reservation.availableUntil)}`
                      : ""
                  }.`,
                  path: "/my-reservations",
                  createdAt:
                    reservation.availableAt || new Date().toISOString(),
                  read: false,
                });
                existingIds.add(id);
              });
          }
        } else {
          errors.push(
            getApiErrorMessage(
              reservationResult.reason,
              "Could not check reservation notifications.",
            ),
          );
        }

        if (wishlistResult.status === "fulfilled") {
          if (!Array.isArray(wishlistResult.value?.content)) {
            errors.push(
              "The server returned invalid wishlist notification data.",
            );
          } else {
            const previousAvailability = readStoredValue(
              wishlistSnapshotKey,
              {},
            );
            const nextAvailability = {};
            wishlistResult.value.content.forEach((wishlistItem) => {
              const book = wishlistItem.book;
              if (!book?.id) return;
              const copies = Number(book.availableCopies) || 0;
              nextAvailability[book.id] = copies;
              if (
                Object.prototype.hasOwnProperty.call(
                  previousAvailability,
                  book.id,
                ) &&
                Number(previousAvailability[book.id]) === 0 &&
                copies > 0
              ) {
                const id = `wishlist-available:${book.id}:${Date.now()}`;
                newNotifications.push({
                  id,
                  title: "A wishlist book is available",
                  message: `${book.title} now has copies available to reserve.`,
                  path: `/books/${book.id}`,
                  createdAt: new Date().toISOString(),
                  read: false,
                });
              }
            });
            localStorage.setItem(
              wishlistSnapshotKey,
              JSON.stringify(nextAvailability),
            );
          }
        } else {
          errors.push(
            getApiErrorMessage(
              wishlistResult.reason,
              "Could not check wishlist availability.",
            ),
          );
        }

        if (newNotifications.length > 0) {
          const nextNotifications = [
            ...newNotifications.reverse(),
            ...existing,
          ].slice(0, 30);
          notificationsRef.current = nextNotifications;
          setNotifications(nextNotifications);
          localStorage.setItem(
            notificationsKey,
            JSON.stringify(nextNotifications),
          );
          setLatestNotification(newNotifications[newNotifications.length - 1]);
        }
        if (active) setNotificationError(errors.join(" "));
      } catch (requestError) {
        if (active) {
          setNotificationError(
            getApiErrorMessage(
              requestError,
              "Could not check for new notifications.",
            ),
          );
        }
      } finally {
        pollInFlight.current = false;
      }
    };

    window.addEventListener("shelfstack-wishlist-updated", pollNotifications);
    pollNotifications();
    const intervalId = window.setInterval(pollNotifications, 3000);
    return () => {
      active = false;
      window.removeEventListener(
        "shelfstack-wishlist-updated",
        pollNotifications,
      );
      window.clearInterval(intervalId);
    };
  }, [user?.id]);

  const markAllNotificationsRead = () => {
    const updatedNotifications = notifications.map((item) => ({
      ...item,
      read: true,
    }));
    notificationsRef.current = updatedNotifications;
    setNotifications(updatedNotifications);
    if (user?.id) {
      localStorage.setItem(
        `shelfstack-notifications-${user.id}`,
        JSON.stringify(updatedNotifications),
      );
    }
  };

  const openNotification = (notification) => {
    const updatedNotifications = notifications.map((item) =>
      item.id === notification.id ? { ...item, read: true } : item,
    );
    notificationsRef.current = updatedNotifications;
    setNotifications(updatedNotifications);
    if (user?.id) {
      localStorage.setItem(
        `shelfstack-notifications-${user.id}`,
        JSON.stringify(updatedNotifications),
      );
    }
    setNotificationAnchor(null);
    navigate(notification.path);
  };

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <AppBar
      position="fixed"
      sx={{
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        bgcolor: "background.paper",
        color: "text.primary",
        boxShadow: "0 1px 0 rgba(68, 58, 42, .1)",
      }}
    >
      <Toolbar sx={{ minHeight: { xs: 68, md: 78 }, px: { xs: 2, md: 4 } }}>
        <IconButton
          color="inherit"
          edge="start"
          onClick={handleDrawerToggle}
          sx={{ mr: 2, display: { md: "none" } }}
        >
          <MenuIcon />
        </IconButton>

        <Typography
          variant="h5"
          component="div"
          sx={{ flexGrow: 1, minWidth: 0 }}
        >
          <Typography
            component="span"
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
            ShelfStack · Member library
          </Typography>
          <Typography
            component="span"
            variant="h6"
            noWrap
            sx={{
              display: "block",
              mt: 0.4,
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontWeight: 700,
            }}
          >
            {currentPage?.title || "Dashboard"}
          </Typography>
        </Typography>
        <Box
          sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 2 } }}
        >
          <Box
            sx={{ display: { xs: "none", sm: "block" }, textAlign: "right" }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {user?.fullName || "Reader"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user?.email || "Your reading account"}
            </Typography>
          </Box>
          <ColorModeToggle />
          <IconButton
            color="inherit"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
            aria-controls={
              notificationAnchor ? "member-notifications" : undefined
            }
            aria-haspopup="true"
            aria-expanded={Boolean(notificationAnchor)}
            onClick={(event) => setNotificationAnchor(event.currentTarget)}
          >
            <Badge badgeContent={unreadCount} color="error">
              <NotificationsNoneIcon />
            </Badge>
          </IconButton>
          <Menu
            id="member-notifications"
            anchorEl={notificationAnchor}
            open={Boolean(notificationAnchor)}
            onClose={() => setNotificationAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{
              paper: {
                sx: {
                  mt: 1.5,
                  width: { xs: "calc(100vw - 32px)", sm: 370 },
                  maxWidth: 370,
                  maxHeight: 450,
                  borderRadius: 3,
                  boxShadow: "0 12px 32px rgba(15, 23, 42, 0.16)",
                },
              },
            }}
          >
            <Box
              sx={{
                px: 2,
                py: 1.5,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid",
                borderColor: "divider",
              }}
            >
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                  Notifications
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Pickup updates and wishlist availability
                </Typography>
              </Box>
              {unreadCount > 0 && (
                <Button
                  size="small"
                  startIcon={<DoneAllIcon />}
                  onClick={markAllNotificationsRead}
                  sx={{ textTransform: "none", fontWeight: 700 }}
                >
                  Mark all read
                </Button>
              )}
            </Box>
            {notificationError && (
              <Alert severity="warning" sx={{ m: 1.5 }}>
                {notificationError}
              </Alert>
            )}
            {notifications.length === 0 ? (
              <Box sx={{ px: 2, py: 4, textAlign: "center" }}>
                <NotificationsNoneIcon
                  sx={{ fontSize: 32, color: "text.disabled", mb: 1 }}
                />
                <Typography variant="body2" color="text.secondary">
                  No notifications yet. We’ll let you know when a reservation is
                  ready or a wishlist book becomes available.
                </Typography>
              </Box>
            ) : (
              notifications.map((notification) => (
                <MenuItem
                  key={notification.id}
                  onClick={() => openNotification(notification)}
                  sx={{
                    alignItems: "flex-start",
                    whiteSpace: "normal",
                    py: 1.5,
                    px: 2,
                    bgcolor: notification.read ? "transparent" : "action.hover",
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: notification.read ? 600 : 800 }}
                    >
                      {notification.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 0.4 }}
                    >
                      {notification.message}
                    </Typography>
                  </Box>
                </MenuItem>
              ))
            )}
          </Menu>
          <Box
            sx={{
              pl: { xs: 0.5, sm: 1.5 },
              borderLeft: { xs: "none", sm: "1px solid" },
              borderColor: "divider",
            }}
          >
            <ProfileMenu />
          </Box>
        </Box>
      </Toolbar>
      <Snackbar
        open={Boolean(latestNotification)}
        autoHideDuration={6000}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        onClose={() => setLatestNotification(null)}
        sx={{ mt: { xs: 7, sm: 8 } }}
      >
        {latestNotification ? (
          <Alert
            severity="info"
            variant="filled"
            onClose={() => setLatestNotification(null)}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => openNotification(latestNotification)}
              >
                View
              </Button>
            }
            sx={{ width: "100%", boxShadow: 4 }}
          >
            <strong>{latestNotification.title}</strong>
            <br />
            {latestNotification.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </AppBar>
  );
};
export default Navbar;
