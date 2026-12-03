import React from "react";
import {
  AccessAlarm,
  ArrowForward,
  CalendarMonth,
  CalendarToday,
  CheckCircle,
  Close,
  EventBusy,
  HourglassBottom,
} from "@mui/icons-material";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { getBookCover } from "../../assets/books/bookCovers";
import { useNavigate } from "react-router";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";

const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

// pill: status badge, bar: gradient strip on top of the card
const statusStyles = {
  PENDING: {
    label: "Pending",
    pill: "bg-amber-50 text-amber-800 ring-1 ring-amber-100",
    bar: "from-amber-400 to-orange-400",
    icon: HourglassBottom,
  },
  AVAILABLE: {
    label: "Ready for pickup",
    pill: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
    bar: "from-emerald-400 to-teal-400",
    icon: CalendarMonth,
  },
  FULFILLED: {
    label: "Fulfilled",
    pill: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100",
    bar: "from-indigo-500 to-purple-500",
    icon: CheckCircle,
  },
  CANCELLED: {
    label: "Cancelled",
    pill: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
    bar: "from-rose-400 to-pink-400",
    icon: Close,
  },
  EXPIRED: {
    label: "Expired",
    pill: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
    bar: "from-slate-300 to-slate-400",
    icon: AccessAlarm,
  },
};

const TimelineItem = ({ icon, label, value, tone = "text-slate-800" }) => (
  <div className="flex items-start gap-2">
    <span className="mt-0.5">{icon}</span>
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className={`text-sm font-bold ${tone}`}>{value}</p>
    </div>
  </div>
);

const MyReservationCard = ({ reservation, onCancel }) => {
  const navigate = useNavigate();
  const [confirmCancel, setConfirmCancel] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const status = statusStyles[reservation.status] || statusStyles.EXPIRED;
  const StatusIcon = status.icon;
  const requestedCopies = Number(reservation.quantity || 1);
  const enoughCopiesAvailable =
    Number(reservation.availableCopies || 0) >= requestedCopies;

  const openBook = () =>
    navigateToBookDetails(navigate, {
      ...reservation,
      id: reservation.bookId,
      title: reservation.bookTitle,
      author: reservation.bookAuthor,
      cover: getBookCover(reservation.bookId),
    });

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-100">
      <div className={`h-1.5 bg-gradient-to-r ${status.bar}`} />

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* status + copies */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${status.pill}`}
          >
            <StatusIcon sx={{ fontSize: 15 }} />
            {status.label}
          </span>
          <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-700 ring-1 ring-purple-100">
            {requestedCopies} {requestedCopies === 1 ? "copy" : "copies"}
          </span>
        </div>

        {/* book header */}
        <div className="mt-4 flex gap-4">
          <button
            type="button"
            aria-label={`View ${reservation.bookTitle}`}
            onClick={openBook}
            className="relative h-[96px] w-16 shrink-0 transition-transform duration-300 hover:-translate-y-1 hover:-rotate-2"
          >
            <img
              src={
                reservation.bookCoverImage || getBookCover(reservation.bookId)
              }
              alt={`Cover of ${reservation.bookTitle}`}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = getBookCover(reservation.bookId);
              }}
              className="h-full w-full rounded-l-sm rounded-r-lg bg-slate-100 object-cover shadow-[0_18px_30px_-10px_rgba(15,23,42,0.55)] ring-1 ring-black/10"
            />
            <span className="pointer-events-none absolute inset-y-0 left-0 w-1.5 rounded-l-sm bg-gradient-to-r from-black/45 via-white/10 to-transparent" />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-1 bottom-1 top-1 w-1 rounded-r-sm"
              style={PAGE_EDGES}
            />
          </button>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={openBook}
              style={SERIF}
              className="line-clamp-2 text-left text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-600"
            >
              {reservation.bookTitle}
            </button>
            {reservation.bookAuthor && (
              <p className="mt-0.5 truncate text-sm text-slate-600">
                {reservation.bookAuthor}
              </p>
            )}
            <p className="mt-0.5 text-xs text-slate-400">
              Book #{reservation.bookId}
            </p>
          </div>
        </div>

        {/* status message */}
        <div className="mt-4 space-y-3">
          {reservation.status === "PENDING" && (
            <div className="rounded-2xl bg-amber-50 px-3.5 py-2.5 text-sm leading-5 text-amber-900 ring-1 ring-amber-100">
              {enoughCopiesAvailable
                ? `${requestedCopies} ${
                    requestedCopies === 1 ? "copy is" : "copies are"
                  } available. Library staff will review your request.`
                : `Your request for ${requestedCopies} ${
                    requestedCopies === 1 ? "copy is" : "copies are"
                  } in the queue.`}
            </div>
          )}
          {reservation.status === "FULFILLED" && (
            <div className="rounded-2xl bg-indigo-50/70 px-3.5 py-2.5 text-sm leading-5 text-indigo-900 ring-1 ring-indigo-100">
              Your pickup was recorded. The requested copies are now in your
              active loans.
            </div>
          )}
          {reservation.status === "AVAILABLE" && (
            <div className="rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-sm leading-5 text-emerald-900 ring-1 ring-emerald-200">
              <p className="font-bold">Your book is ready to collect.</p>
              <p className="mt-1">
                Please pick it up by{" "}
                <strong>
                  {reservation.availableUntil
                    ? formatDate(reservation.availableUntil)
                    : "the end of the 3-day pickup window"}
                </strong>
                . The loan starts when library staff records your pickup.
              </p>
            </div>
          )}

          {/* timeline */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
            <TimelineItem
              icon={<AccessAlarm sx={{ fontSize: 16, color: "#94a3b8" }} />}
              label="Reserved"
              value={formatDate(reservation.reservedAt)}
            />
            {reservation.availableAt && (
              <TimelineItem
                icon={<CalendarToday sx={{ fontSize: 16, color: "#10b981" }} />}
                label="Available"
                value={formatDate(reservation.availableAt)}
                tone="text-emerald-700"
              />
            )}
            {reservation.fulfilledAt && (
              <TimelineItem
                icon={
                  <CheckCircle sx={{ fontSize: 16, color: "primary.main" }} />
                }
                label="Fulfilled"
                value={formatDate(reservation.fulfilledAt)}
                tone="text-indigo-700"
              />
            )}
            {reservation.expired && (
              <TimelineItem
                icon={<EventBusy sx={{ fontSize: 16, color: "#f43f5e" }} />}
                label="Expired"
                value={
                  reservation.availableUntil
                    ? formatDate(reservation.availableUntil)
                    : "Pickup window missed"
                }
                tone="text-rose-700"
              />
            )}
          </div>
        </div>

        {/* actions */}
        <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
          <button
            type="button"
            onClick={openBook}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
          >
            View book
            <ArrowForward sx={{ fontSize: 16 }} />
          </button>
          {reservation.canBeCancelled && (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="inline-flex flex-1 items-center justify-center rounded-full bg-white px-5 py-2 text-sm font-bold text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <Dialog
        open={confirmCancel}
        onClose={() => !cancelling && setConfirmCancel(false)}
        aria-labelledby={`cancel-reservation-title-${reservation.id}`}
        slotProps={{ paper: { sx: { borderRadius: 6 } } }}
      >
        <DialogTitle
          id={`cancel-reservation-title-${reservation.id}`}
          sx={{ ...SERIF, fontWeight: 700 }}
        >
          Cancel reservation?
        </DialogTitle>
        <DialogContent>
          Are you sure you want to cancel your reservation for{" "}
          <strong>{reservation.bookTitle}</strong>?
          {reservation.canBeCancelled !== true && (
            <Alert severity="warning" sx={{ mt: 2, borderRadius: 3 }}>
              This reservation can no longer be cancelled.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setConfirmCancel(false)}
            disabled={cancelling}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: 999,
              px: 2.5,
              color: "primary.main",
            }}
          >
            Keep reservation
          </Button>
          <Button
            color="error"
            variant="contained"
            disabled={cancelling || reservation.canBeCancelled !== true}
            onClick={async () => {
              setCancelling(true);
              const cancelled = await onCancel(reservation.id);
              setCancelling(false);
              if (cancelled) setConfirmCancel(false);
            }}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: 999,
              px: 2.5,
              boxShadow: "0 8px 18px rgba(244,63,94,.25)",
            }}
          >
            {cancelling ? "Cancelling..." : "Cancel reservation"}
          </Button>
        </DialogActions>
      </Dialog>
    </article>
  );
};

export default MyReservationCard;
