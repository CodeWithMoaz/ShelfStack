import React from "react";
import {
  Dashboard,
  EventAvailable,
  LibraryBooks,
  PeopleAlt,
  SwapHoriz,
} from "@mui/icons-material";

export const adminNavigationItems = [
  {
    title: "Dashboard",
    path: "/admin/dashboard",
    icon: <Dashboard />,
    description: "Library overview",
  },
  {
    title: "Books",
    path: "/admin/books",
    icon: <LibraryBooks />,
    description: "Catalog management",
  },
  {
    title: "Loans",
    path: "/admin/loans",
    icon: <SwapHoriz />,
    description: "Borrowing activity",
  },
  {
    title: "Reservations",
    path: "/admin/reservations",
    icon: <EventAvailable />,
    description: "Review and approve book requests",
  },
  {
    title: "Users",
    path: "/admin/users",
    icon: <PeopleAlt />,
    description: "Member directory",
  },
];
