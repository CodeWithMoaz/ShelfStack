import React from "react";
import { apiRequest, getApiErrorMessage } from "../../api/client";

/**
 * Polls for things that need the member's attention (a reservation ready for
 * pickup, unpaid fines). Used once by UserSidebar so the desktop and mobile
 * drawers share a single poller instead of each running their own.
 */
const useSidebarAlerts = () => {
  const [attention, setAttention] = React.useState({
    reservations: false,
    fines: false,
  });
  const [alertError, setAlertError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    let inFlight = false;

    const refreshAlerts = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const [reservationResult, fineResult] = await Promise.allSettled([
          apiRequest("/api/reservations/my?activeOnly=true&page=0&size=100"),
          apiRequest("/api/fines/my"),
        ]);
        if (!active) return;

        const nextAttention = { reservations: false, fines: false };
        const errors = [];
        if (reservationResult.status === "fulfilled") {
          if (!Array.isArray(reservationResult.value?.content)) {
            errors.push("Reservation alerts could not be loaded.");
          } else {
            nextAttention.reservations = reservationResult.value.content.some(
              (reservation) => reservation.status === "AVAILABLE",
            );
          }
        } else {
          errors.push(
            getApiErrorMessage(
              reservationResult.reason,
              "Reservation alerts could not be loaded.",
            ),
          );
        }

        if (fineResult.status === "fulfilled") {
          if (!Array.isArray(fineResult.value)) {
            errors.push("Fine alerts could not be loaded.");
          } else {
            nextAttention.fines = fineResult.value.some((fine) =>
              ["PENDING", "PARTIALLY_PAID"].includes(fine.status),
            );
          }
        } else {
          errors.push(
            getApiErrorMessage(
              fineResult.reason,
              "Fine alerts could not be loaded.",
            ),
          );
        }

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

  return { attention, alertError };
};

export default useSidebarAlerts;
