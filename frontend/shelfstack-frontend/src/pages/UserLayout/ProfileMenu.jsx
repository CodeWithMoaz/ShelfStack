import React from "react";
import {
  Avatar,
  Box,
  ButtonBase,
  Divider,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  Dashboard,
  EventNote,
  Receipt,
  CardMembership,
  Edit,
  Logout,
} from "@mui/icons-material";
import { useNavigate } from "react-router";
import { clearSession, readSessionUser } from "../../api/client";

// Optional: add Playfair Display from Google Fonts in index.html.
const SERIF = '"Playfair Display", "Iowan Old Style", Georgia, serif';

const shortcuts = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: <Dashboard fontSize="small" />,
    color: "#6366f1",
  },
  {
    label: "My Loans",
    path: "/my-loans",
    icon: <EventNote fontSize="small" />,
    color: "#8b5cf6",
  },
  {
    label: "My Fines",
    path: "/my-fines",
    icon: <Receipt fontSize="small" />,
    color: "#f59e0b",
  },
  {
    label: "Subscriptions",
    path: "/subscriptions",
    icon: <CardMembership fontSize="small" />,
    color: "#10b981",
  },
];

const IconTile = ({ color, children }) => (
  <Box
    sx={{
      width: 32,
      height: 32,
      mr: 1.5,
      flexShrink: 0,
      borderRadius: "10px",
      display: "grid",
      placeItems: "center",
      color,
      bgcolor: alpha(color, 0.13),
      transition: "transform .25s ease",
    }}
    className="profile-tile"
  >
    {children}
  </Box>
);

const itemSx = {
  mx: 1,
  my: 0.25,
  py: 0.9,
  borderRadius: "12px",
  "&:hover .profile-tile": { transform: "scale(1.12) rotate(-6deg)" },
};

const ProfileMenu = () => {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const navigate = useNavigate();
  const [sessionUser, setSessionUser] = React.useState(() => readSessionUser());
  const user = sessionUser || {
    fullName: "Reader",
    membership: "Library member",
  };
  const name = user.fullName || "Reader";
  const initial = name.charAt(0).toUpperCase();
  const subtitle = user.email || user.membership || "Library member";
  const open = Boolean(anchorEl);

  React.useEffect(() => {
    const refreshUser = () => setSessionUser(readSessionUser());
    window.addEventListener("shelfstack-session-updated", refreshUser);
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener("shelfstack-session-updated", refreshUser);
      window.removeEventListener("storage", refreshUser);
    };
  }, []);

  const handleClose = () => setAnchorEl(null);
  const handleNavigate = (path) => {
    handleClose();
    navigate(path);
  };
  const handleLogout = () => {
    handleClose();
    clearSession();
    navigate("/");
  };

  return (
    <>
      <ButtonBase
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-label="Open profile menu"
        aria-controls={open ? "profile-menu" : undefined}
        aria-haspopup="true"
        aria-expanded={open ? "true" : undefined}
        sx={{
          ml: 1,
          p: "2px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, #6366f1, #a855f7, #f59e0b)",
          transition: "transform .25s ease, box-shadow .25s ease",
          "&:hover": {
            transform: "scale(1.07)",
            boxShadow: "0 0 0 4px rgba(99, 102, 241, 0.18)",
          },
        }}
      >
        <Avatar
          src={user.profilePicture}
          alt={name}
          sx={{
            width: 36,
            height: 36,
            fontWeight: 800,
            fontSize: 15,
            bgcolor: "#4f46e5",
            border: "2px solid",
            borderColor: "background.paper",
          }}
        >
          {initial}
        </Avatar>
      </ButtonBase>

      <Menu
        id="profile-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            sx: {
              mt: 1.5,
              width: 280,
              maxWidth: "calc(100vw - 24px)",
              borderRadius: "22px",
              border: "1px solid",
              borderColor: "divider",
              boxShadow: "0 24px 60px -12px rgba(15, 23, 42, 0.35)",
              overflow: "hidden",
            },
          },
          list: { sx: { p: 0, pb: 1 } },
        }}
      >
        {/* Header */}
        <Box
          sx={{
            position: "relative",
            overflow: "hidden",
            px: 2.25,
            py: 2.25,
            mb: 1,
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            color: "#fff",
            background:
              "linear-gradient(135deg, #020617 0%, #1e1b4b 55%, #581c87 100%)",
          }}
        >
          <Box
            aria-hidden
            sx={{
              position: "absolute",
              top: -40,
              right: -30,
              width: 140,
              height: 140,
              borderRadius: "50%",
              bgcolor: "rgba(168, 85, 247, 0.35)",
              filter: "blur(40px)",
            }}
          />
          <Avatar
            src={user.profilePicture}
            alt={name}
            sx={{
              position: "relative",
              width: 48,
              height: 48,
              fontWeight: 800,
              background: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)",
              boxShadow: "0 0 0 2px rgba(255,255,255,0.35)",
            }}
          >
            {initial}
          </Avatar>
          <Box sx={{ position: "relative", minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontFamily: SERIF, fontWeight: 700, fontSize: 17 }}
            >
              {name}
            </Typography>
            <Typography
              noWrap
              variant="caption"
              sx={{ display: "block", color: "rgba(226, 232, 240, 0.75)" }}
            >
              {subtitle}
            </Typography>
          </Box>
        </Box>

        {shortcuts.map((shortcut) => (
          <MenuItem
            key={shortcut.path}
            onClick={() => handleNavigate(shortcut.path)}
            sx={itemSx}
          >
            <IconTile color={shortcut.color}>{shortcut.icon}</IconTile>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {shortcut.label}
            </Typography>
          </MenuItem>
        ))}

        <Divider sx={{ my: 0.75 }} />

        <MenuItem onClick={() => handleNavigate("/profile")} sx={itemSx}>
          <IconTile color="#0ea5e9">
            <Edit fontSize="small" />
          </IconTile>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Edit profile
          </Typography>
        </MenuItem>

        <MenuItem onClick={handleLogout} sx={{ ...itemSx, color: "#e11d48" }}>
          <IconTile color="#e11d48">
            <Logout fontSize="small" />
          </IconTile>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Logout
          </Typography>
        </MenuItem>
      </Menu>
    </>
  );
};

export default ProfileMenu;
