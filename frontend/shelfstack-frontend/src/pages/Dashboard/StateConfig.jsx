import React from "react";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import HistoryIcon from "@mui/icons-material/History";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { LibraryBooks } from "@mui/icons-material";

export const statsConfig = ({
  activeLoans,
  activeReservations,
  returnedBooks,
  overdueLoans,
  planName,
  maxBooksAllowed,
  maxReservationsAllowed,
}) => [
  {
    id: "loans",
    title: "Current Loans",
    subtitle: `${planName}: ${activeLoans} of ${maxBooksAllowed} allowed`,
    value: activeLoans,
    icon: <LibraryBooks sx={{ fontSize: 32, color: "#356348" }} />,
    bgColor: "bg-indigo-100",
    textColor: "text-indigo-600",
  },
  {
    id: "reservations",
    title: "Reserved Copies",
    subtitle: `${activeReservations} of ${maxReservationsAllowed || "—"} allowed`,
    value: activeReservations,
    icon: <EventAvailableIcon sx={{ fontSize: 32, color: "#b76c3e" }} />,
    bgColor: "bg-purple-100",
    textColor: "text-purple-600",
  },
  {
    id: "read",
    title: "Books Returned",
    subtitle: "Completed loan records",
    value: returnedBooks,
    icon: <HistoryIcon sx={{ fontSize: 32, color: "#10B981" }} />,
    bgColor: "bg-green-100",
    textColor: "text-green-600",
  },
  {
    id: "overdue",
    title: "Overdue",
    subtitle: "Please return these books",
    value: overdueLoans,
    icon: <TrendingUpIcon sx={{ fontSize: 32, color: "#F59E0B" }} />,
    bgColor: "bg-orange-100",
    textColor: "text-orange-600",
  },
];

export default function StateConfig(props) {
  return statsConfig(props);
}
