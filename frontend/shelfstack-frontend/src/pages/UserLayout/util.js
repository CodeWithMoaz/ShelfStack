export const isActive = (path, location) => {
  if (path === "/") {
    return location?.pathname === "/";
  }
  return location?.pathname.startsWith(path);
};

// Shared layout sizes (sidebar, navbar and layout must agree).
export const SIDEBAR_WIDTH = 260;
export const NAVBAR_HEIGHT = { xs: 68, md: 78 };
