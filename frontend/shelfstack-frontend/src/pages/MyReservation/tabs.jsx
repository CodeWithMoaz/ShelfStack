// tabs.jsx
import { AccessAlarm, Book, CheckCircle } from "@mui/icons-material";

// `value` is the list of statuses to show (null = everything).
// `empty` is the headline shown when the tab has no reservations.
const tabs = [
  {
    label: "All reservations",
    value: null,
    empty: "You have no reservations yet",
    icon: <Book sx={{ fontSize: 18 }} />,
  },
  {
    label: "Active",
    value: ["PENDING", "AVAILABLE"],
    empty: "No active reservations",
    icon: <AccessAlarm sx={{ fontSize: 18 }} />,
  },
  {
    label: "Completed",
    value: ["FULFILLED", "CANCELLED", "EXPIRED"],
    empty: "No completed reservations",
    icon: <CheckCircle sx={{ fontSize: 18 }} />,
  },
];

export default tabs;
