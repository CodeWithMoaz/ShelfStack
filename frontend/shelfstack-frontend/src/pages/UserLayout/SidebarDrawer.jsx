import React from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Avatar, Tooltip } from "@mui/material";
import { Logout, MenuBook } from "@mui/icons-material";
import { navigationItems, secondaryItems } from "./NavigationItems";
import { isActive } from "./util";
import { clearSession, readSessionUser } from "../../api/client";

const SectionLabel = ({ children }) => (
  <p className="px-3 pb-2 pt-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-indigo-300/70">
    {children}
  </p>
);

const NavItem = ({ item, active, attention, onNavigate }) => (
  <li>
    <Link
      to={item.path}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-2xl px-3 py-2 ring-1 transition duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300 ${
        active
          ? "bg-gradient-to-r from-indigo-500/25 via-purple-500/15 to-transparent text-white ring-white/15"
          : "text-slate-300 ring-transparent hover:bg-white/5 hover:text-white motion-safe:hover:translate-x-1"
      }`}
    >
      {active && (
        <span
          aria-hidden
          className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-indigo-300 to-purple-400 shadow-[0_0_14px_rgba(129,140,248,0.9)]"
        />
      )}

      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition duration-300 ${
          active
            ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-950/60"
            : "bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white motion-safe:group-hover:scale-110"
        }`}
      >
        {React.cloneElement(item.icon, { fontSize: "small" })}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{item.title}</span>
        {item.description && (
          <span className="block truncate text-[11px] text-slate-400 [@media(max-height:800px)]:hidden">
            {item.description}
          </span>
        )}
      </span>

      {attention && (
        <span
          role="status"
          aria-label={`${item.title} needs attention`}
          className="relative flex h-2.5 w-2.5 shrink-0"
        >
          <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-400" />
        </span>
      )}
    </Link>
  </li>
);

/**
 * The sidebar contents. `variant="mobile"` drops the brand header because the
 * mobile drawer opens underneath the navbar.
 */
const SidebarDrawer = ({
  variant = "desktop",
  attention = {},
  alertError = "",
  onNavigate,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = React.useState(() => readSessionUser());

  React.useEffect(() => {
    const refreshUser = () => setUser(readSessionUser());
    window.addEventListener("shelfstack-session-updated", refreshUser);
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener("shelfstack-session-updated", refreshUser);
      window.removeEventListener("storage", refreshUser);
    };
  }, []);

  const handleLogout = () => {
    onNavigate?.();
    clearSession();
    navigate("/");
  };

  const name = user?.fullName || "Reader";

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-slate-950 via-indigo-950 to-purple-950 text-white">
      {/* Atmosphere */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-purple-500/25 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* Brand */}
      {variant === "desktop" && (
        <Link
          to="/dashboard"
          aria-label="ShelfStack dashboard"
          className="relative flex shrink-0 items-center gap-3 px-5 pb-3 pt-6"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-950/60 ring-1 ring-white/20 transition-transform duration-500 hover:rotate-6">
            <MenuBook />
          </span>
          <span>
            <span className="block text-lg font-extrabold leading-tight tracking-tight">
              ShelfStack
            </span>
            <span className="block bg-gradient-to-r from-indigo-200 to-purple-200 bg-clip-text text-[10px] font-bold uppercase tracking-[0.25em] text-transparent">
              Library Hub
            </span>
          </span>
        </Link>
      )}

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className="relative min-h-0 flex-1 overflow-y-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <SectionLabel>Menu</SectionLabel>
        <ul className="space-y-1">
          {navigationItems.map((item) => (
            <NavItem
              key={item.path}
              item={item}
              active={isActive(item.path, location)}
              attention={Boolean(attention[item.badge])}
              onNavigate={onNavigate}
            />
          ))}
        </ul>

        {alertError && (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-amber-400/10 px-3 py-2 text-xs leading-5 text-amber-200 ring-1 ring-amber-300/20"
          >
            {alertError}
          </p>
        )}

        <SectionLabel>Account</SectionLabel>
        <ul className="space-y-1">
          {secondaryItems.map((item) => (
            <NavItem
              key={item.path}
              item={item}
              active={isActive(item.path, location)}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </nav>

      {/* Member card */}
      <div className="relative shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10 backdrop-blur">
          <Avatar
            src={user?.profilePicture}
            alt={name}
            sx={{
              width: 40,
              height: 40,
              fontWeight: 800,
              background: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)",
              boxShadow: "0 0 0 2px rgba(255,255,255,0.2)",
            }}
          >
            {name.charAt(0).toUpperCase()}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{name}</p>
            <p className="truncate text-[11px] text-slate-400">
              {user?.email || "Library member"}
            </p>
          </div>
          <Tooltip title="Log out" placement="top">
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300 ring-1 ring-rose-400/20 transition hover:bg-rose-500/25 hover:text-rose-200 motion-safe:hover:-translate-y-0.5"
            >
              <Logout fontSize="small" />
            </button>
          </Tooltip>
        </div>
        <p className="mt-3 text-center text-[11px] text-slate-500">
          © 2026 ShelfStack. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default SidebarDrawer;
