import React from "react";
import { AccessTime, CalendarMonth, MenuBook } from "@mui/icons-material";
import { Button, Chip } from "@mui/material";
import { useNavigate } from "react-router";
import { getBookCover } from "../../assets/books/bookCovers";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";

const formatDate = (date) => (date ? new Date(date).toLocaleDateString() : "—");

const Reservation = ({ reservations = [] }) => {
  const navigate = useNavigate();
  const readyForStaffCount = reservations
    .filter(
      (reservation) =>
        reservation.status === "PENDING" &&
        Number(reservation.availableCopies || 0) >=
          Number(reservation.quantity || 1),
    )
    .reduce(
      (total, reservation) => total + Number(reservation.quantity || 1),
      0,
    );

  return (
    <section className="p-5 sm:p-7">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-2xl font-extrabold text-gray-900">
            Your reservations
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Staff review requests here. Approved requests move into your loans.
          </p>
        </div>
        <Chip
          label={`${readyForStaffCount} copies ready for staff review`}
          color={readyForStaffCount ? "success" : "default"}
          variant="outlined"
        />
      </div>

      {reservations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 py-12 text-center">
          <MenuBook sx={{ fontSize: 44, color: "#9fc2a8" }} />
          <p className="mt-3 font-semibold text-gray-700">
            You don’t have any active reservations.
          </p>
          <Button
            onClick={() => navigate("/books")}
            sx={{ mt: 1, textTransform: "none", fontWeight: 700 }}
          >
            Browse books
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {reservations.map((reservation) => {
            const availableToStaff =
              reservation.status === "PENDING" &&
              Number(reservation.availableCopies || 0) >=
                Number(reservation.quantity || 1);
            const statusLabel =
              reservation.status === "AVAILABLE"
                ? "Ready for pickup"
                : availableToStaff
                  ? "Awaiting staff approval"
                  : "In queue";
            return (
              <article
                key={reservation.id}
                className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <button
                  type="button"
                  aria-label={`View ${reservation.bookTitle}`}
                  onClick={() =>
                    navigateToBookDetails(navigate, {
                      ...reservation,
                      id: reservation.bookId,
                      title: reservation.bookTitle,
                      author: reservation.bookAuthor,
                    })
                  }
                  className="h-20 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg shadow-sm"
                >
                  <img
                    src={getBookCover(reservation.bookId)}
                    alt={`Cover of ${reservation.bookTitle}`}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigateToBookDetails(navigate, {
                          ...reservation,
                          id: reservation.bookId,
                          title: reservation.bookTitle,
                          author: reservation.bookAuthor,
                        })
                      }
                      className="text-left text-lg font-bold text-gray-900 hover:text-indigo-600"
                    >
                      {reservation.bookTitle}
                    </button>
                    <Chip
                      label={statusLabel}
                      color={
                        availableToStaff || reservation.status === "AVAILABLE"
                          ? "success"
                          : "warning"
                      }
                      size="small"
                    />
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    by {reservation.bookAuthor}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                    <span className="font-semibold text-indigo-700">
                      {reservation.quantity || 1}{" "}
                      {Number(reservation.quantity || 1) === 1
                        ? "copy requested"
                        : "copies requested"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarMonth sx={{ fontSize: 16 }} />
                      Reserved {formatDate(reservation.reservedAt)}
                    </span>
                    {reservation.availableUntil ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                        <AccessTime sx={{ fontSize: 16 }} />
                        Pick up by {formatDate(reservation.availableUntil)}
                      </span>
                    ) : (
                      <span>
                        Queue position:{" "}
                        <strong className="text-gray-700">
                          {reservation.queuePosition ?? "—"}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  variant={availableToStaff ? "contained" : "outlined"}
                  onClick={() =>
                    navigateToBookDetails(navigate, {
                      ...reservation,
                      id: reservation.bookId,
                      title: reservation.bookTitle,
                      author: reservation.bookAuthor,
                      cover: getBookCover(reservation.bookId),
                    })
                  }
                  sx={{
                    flexShrink: 0,
                    textTransform: "none",
                    fontWeight: 700,
                    ...(availableToStaff && {
                      background:
                        "linear-gradient(135deg, #356348 0%, #b76c3e 100%)",
                    }),
                  }}
                >
                  View book
                </Button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default Reservation;
