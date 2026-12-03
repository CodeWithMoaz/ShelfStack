import React from "react";
import { ArrowForward, MenuBook } from "@mui/icons-material";
import { Alert, Button, Chip, CircularProgress } from "@mui/material";
import { useNavigate } from "react-router";
import { getBookCover } from "../../assets/books/bookCovers";
import { apiRequest, getApiErrorMessage } from "../../api/client";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";

const Recommendation = () => {
  const navigate = useNavigate();
  const [books, setBooks] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    apiRequest(
      "/api/books?availableOnly=true&page=0&size=3&sortBy=createdAt&sortDirection=DESC",
    )
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid book list.");
        }
        if (active) setBooks(result.content);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getApiErrorMessage(requestError, "Could not load available books."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="p-5 sm:p-7">
      <div className="mb-6">
        <h3 className="text-2xl font-extrabold text-gray-900">
          Available from the catalog
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Current picks with copies available to check out.
        </p>
      </div>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      {loading ? (
        <div className="flex justify-center py-12">
          <CircularProgress aria-label="Loading available books" />
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 py-12 text-center">
          <MenuBook sx={{ fontSize: 44, color: "#9fc2a8" }} />
          <p className="mt-3 font-semibold text-gray-700">
            No available books were found.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {books.map((book) => (
            <article
              key={book.id}
              className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-100 to-purple-100">
                <button
                  type="button"
                  aria-label={`View ${book.title}`}
                  onClick={() => navigateToBookDetails(navigate, book)}
                  className="h-full w-full cursor-pointer"
                >
                  <img
                    src={book.coverImageUrl || getBookCover(book.id)}
                    alt={`Cover of ${book.title}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              </div>
              <div className="p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Chip
                    label={book.genreName || "Catalog"}
                    size="small"
                    color="primary"
                  />
                  <span className="text-xs font-semibold text-emerald-700">
                    {book.availableCopies} available
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToBookDetails(navigate, book)}
                  className="text-left text-lg font-bold text-gray-900 hover:text-indigo-600"
                >
                  {book.title}
                </button>
                <p className="mt-1 text-sm text-gray-500">by {book.author}</p>
                <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-gray-600">
                  {book.description ||
                    "Explore this title in the ShelfStack catalog."}
                </p>
                <Button
                  fullWidth
                  variant="contained"
                  endIcon={<ArrowForward />}
                  onClick={() => navigateToBookDetails(navigate, book)}
                  sx={{
                    mt: 2,
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 700,
                    background:
                      "linear-gradient(135deg, #356348 0%, #b76c3e 100%)",
                  }}
                >
                  View book
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default Recommendation;
