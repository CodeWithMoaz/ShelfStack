import React from "react";
import { AutoStories, CalendarMonth } from "@mui/icons-material";
import { Button, Chip } from "@mui/material";
import { useNavigate } from "react-router";
import { getBookCover } from "../../assets/books/bookCovers";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";

const formatDate = (date) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString() : "—";

const ReadingHistory = ({ loans = [] }) => {
  const navigate = useNavigate();

  return (
    <section className="p-5 sm:p-7">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-2xl font-extrabold text-gray-900">
            Returned books
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Completed loans recorded by the library.
          </p>
        </div>
        <Chip
          icon={<AutoStories />}
          label={`${loans.length} returned`}
          color="primary"
          variant="outlined"
        />
      </div>

      {loans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 py-12 text-center">
          <AutoStories sx={{ fontSize: 44, color: "primary.main" }} />
          <p className="mt-3 font-semibold text-gray-700">
            Your returned books will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[560px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Book</th>
                <th className="px-5 py-4 font-semibold">Returned</th>
                <th className="px-5 py-4 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loans.map((loan) => (
                <tr key={loan.id} className="bg-white">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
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
                        className="h-14 w-10 shrink-0 cursor-pointer rounded shadow-sm"
                      >
                        <img
                          src={loan.bookCoverImage || getBookCover(loan.bookId)}
                          alt={`Cover of ${loan.bookTitle}`}
                          className="h-full w-full rounded object-cover"
                        />
                      </button>
                      <div>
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
                          className="text-left font-bold text-gray-900 hover:text-indigo-600"
                        >
                          {loan.bookTitle}
                        </button>
                        <div className="mt-1 text-sm text-gray-500">
                          {loan.bookAuthor}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-2">
                      <CalendarMonth
                        sx={{ fontSize: 16, color: "primary.main" }}
                      />
                      {formatDate(loan.returnDate)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() =>
                        navigateToBookDetails(navigate, {
                          ...loan,
                          id: loan.bookId,
                          title: loan.bookTitle,
                          author: loan.bookAuthor,
                          cover:
                            loan.bookCoverImage || getBookCover(loan.bookId),
                        })
                      }
                      sx={{ textTransform: "none", fontWeight: 700 }}
                    >
                      View book
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default ReadingHistory;
