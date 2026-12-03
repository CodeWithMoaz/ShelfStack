import React from "react";
import {
  ArrowBack,
  ArrowForward,
  EventAvailable,
  Favorite,
  LibraryBooks,
  MenuBook,
  Search,
} from "@mui/icons-material";
import { Alert } from "@mui/material";
import WishlistCard from "./WishlistCard";
import { apiRequest, getApiErrorMessage } from "../../api/client";
import { getBookCover } from "../../assets/books/bookCovers";
import {
  BookCover,
  PageHero,
  PageShell,
  PaperSheet,
  SERIF,
  StatTile,
} from "../shared/LibraryLayout";

// Index 0 sits in front, centred; the others fan out behind it.
const FAN_POSITIONS = [
  "left-1/2 top-0 z-30 -translate-x-1/2 hover:-translate-y-3",
  "left-[4%] top-[12%] z-10 -rotate-[11deg] hover:-translate-y-3 hover:-rotate-[6deg] sm:left-[8%]",
  "right-[4%] top-[12%] z-20 rotate-[11deg] hover:-translate-y-3 hover:rotate-[6deg] sm:right-[8%]",
];

const coverOf = (book) => book.coverImageUrl || getBookCover(book.id);

const Wishlist = () => {
  const [books, setBooks] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/wishlist/my-wishlist?page=${page}&size=10`)
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid wishlist.");
        }
        if (active) {
          setBooks(
            result.content.map((item) => ({
              ...item.book,
              wishlistId: item.id,
              genre: item.book?.genreName || "Featured",
              addedAt: item.addedAt
                ? new Date(item.addedAt).toLocaleDateString()
                : "",
            })),
          );
          setTotalPages(result.totalPages || 0);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setBooks([]);
          setError(
            getApiErrorMessage(requestError, "Could not load your wishlist."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, refreshKey]);

  const filteredBooks = books.filter((book) => {
    const term = searchTerm.toLowerCase();
    return (
      (book.title || "").toLowerCase().includes(term) ||
      (book.author || "").toLowerCase().includes(term) ||
      (book.genre || "").toLowerCase().includes(term)
    );
  });

  const removeBook = async (bookToRemove) => {
    try {
      await apiRequest(`/api/wishlist/remove/${bookToRemove.id}`, {
        method: "DELETE",
      });
      if (books.length === 1 && page > 0) setPage((current) => current - 1);
      else setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not remove this book."));
    }
  };

  const availableCount = books.filter(
    (book) => book.availableCopies > 0,
  ).length;
  const genreCount = new Set(books.map((book) => book.genre)).size;

  const stats = [
    {
      label: "Saved books",
      value: books.length,
      icon: <Favorite />,
      tone: "from-purple-500 to-fuchsia-500",
    },
    {
      label: "Available now",
      value: availableCount,
      icon: <EventAvailable />,
      tone: "from-emerald-600 to-amber-600",
    },
    {
      label: "Genres",
      value: genreCount,
      icon: <LibraryBooks />,
      tone: "from-indigo-500 to-blue-500",
    },
  ];

  const fan = (
    <div className="relative h-[clamp(14rem,48vw,21rem)]">
      <div
        aria-hidden
        className="absolute inset-x-8 top-10 h-3/4 rounded-full bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur-3xl"
      />
      {loading
        ? FAN_POSITIONS.map((position, index) => (
            <div key={index} className={`absolute ${position} w-[34%]`}>
              <div className="aspect-[2/3] animate-pulse rounded-lg bg-gradient-to-br from-indigo-400/30 to-purple-400/20 ring-1 ring-white/10" />
            </div>
          ))
        : books.slice(0, 3).map((book, index) => (
            <div
              key={book.id ?? book.title}
              className={`group absolute w-[34%] transition-all duration-500 ease-out ${FAN_POSITIONS[index]}`}
            >
              <BookCover
                src={coverOf(book)}
                alt={`Cover of ${book.title}`}
                className="w-full"
              />
            </div>
          ))}

      {!loading && books.length === 0 && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="flex flex-col items-center gap-3 text-slate-300">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <MenuBook sx={{ fontSize: 32 }} />
            </span>
            <p className="text-sm">Saved books will appear here.</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <PageShell image={books[0] ? coverOf(books[0]) : undefined}>
      <PageHero
        badge="Your reading list"
        badgeIcon={<Favorite sx={{ fontSize: 18 }} />}
        title="My wishlist."
        accent="Books waiting for you."
        subtitle="Keep track of books you want to read next and see at a glance which ones are on the shelf."
        aside={fan}
      />

      <PaperSheet>
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
            {error}
          </Alert>
        )}

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-6">
          {stats.map((stat) => (
            <StatTile key={stat.label} {...stat} />
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-8">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search your wishlist by title, author, or genre"
            aria-label="Search your wishlist"
            className="w-full rounded-full border-0 bg-white py-3.5 pl-14 pr-5 text-slate-900 shadow-sm ring-1 ring-slate-200 transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((key) => (
              <div
                key={key}
                className="animate-pulse overflow-hidden rounded-3xl bg-white ring-1 ring-slate-100"
              >
                <div className="h-56 bg-slate-200" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-16 rounded-full bg-slate-200" />
                  <div className="h-4 w-3/4 rounded-full bg-slate-200" />
                  <div className="h-3 w-1/2 rounded-full bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-slate-100">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
              <Favorite />
            </span>
            <h2
              style={SERIF}
              className="mt-5 text-2xl font-bold text-slate-900"
            >
              {books.length === 0
                ? "Your wishlist is empty"
                : "No matching books"}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {books.length === 0
                ? "Browse the collection and save books you want to read."
                : "Try a different title, author, or genre."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBooks.map((book) => (
              <WishlistCard
                key={`${book.id}-${book.title}`}
                book={book}
                onRemove={removeBook}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={page === 0 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:text-indigo-700 hover:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowBack sx={{ fontSize: 16 }} />
              Previous
            </button>
            <span className="text-sm font-medium text-slate-600">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-900/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              Next
              <ArrowForward sx={{ fontSize: 16 }} />
            </button>
          </div>
        )}
      </PaperSheet>
    </PageShell>
  );
};

export default Wishlist;
