import React from "react";
import { AccessTime } from "@mui/icons-material";
import { Chip, Button } from "@mui/material";
import GetStatusChip from "./GetStatusChip";
import { useNavigate } from "react-router";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import { getBookCover } from "../../assets/books/bookCovers";

const CurrentLoanCard = ({ loan }) => {
  const navigate = useNavigate();
  const isOverdue = loan.status === "OVERDUE";
  const days = isOverdue
    ? Number(loan.overdueDays || 0)
    : Number(loan.remainingDays || 0);

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-sm sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <button
          type="button"
          aria-label={`View ${loan.bookTitle}`}
          onClick={() =>
            navigateToBookDetails(navigate, {
              ...loan,
              id: loan.bookId,
              title: loan.bookTitle,
              author: loan.bookAuthor,
            })
          }
          className="h-24 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-indigo-50 shadow-sm"
        >
          <img
            src={loan.bookCoverImage || getBookCover(loan.bookId)}
            alt={`Cover of ${loan.bookTitle}`}
            className="h-full w-full object-cover"
          />
        </button>

        <div className="min-w-0">
          <button
            type="button"
            onClick={() =>
              navigateToBookDetails(navigate, {
                ...loan,
                id: loan.bookId,
                title: loan.bookTitle,
                author: loan.bookAuthor,
              })
            }
            className="truncate text-left text-lg font-extrabold text-gray-900 hover:text-indigo-600"
          >
            {loan.bookTitle}
          </button>
          <p className="mt-1 truncate text-sm text-gray-600">
            by {loan.bookAuthor}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <GetStatusChip status={loan.status} />
            <Chip
              icon={<AccessTime sx={{ fontSize: "16px !important" }} />}
              label={`${days} ${days === 1 ? "day" : "days"} ${
                isOverdue ? "overdue" : "left"
              }`}
              size="small"
              color={isOverdue ? "error" : "default"}
              variant="outlined"
            />
            <span className="text-xs text-gray-500">
              Due{" "}
              {loan.dueDate
                ? new Date(`${loan.dueDate}T00:00:00`).toLocaleDateString()
                : "—"}
            </span>
          </div>
        </div>
      </div>
      <div className="sm:shrink-0">
        <Button
          variant="outlined"
          size="small"
          onClick={() =>
            navigateToBookDetails(navigate, {
              ...loan,
              id: loan.bookId,
              title: loan.bookTitle,
              author: loan.bookAuthor,
            })
          }
          sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
        >
          View book
        </Button>
      </div>
    </article>
  );
};

export default CurrentLoanCard;
