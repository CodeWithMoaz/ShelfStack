import React from "react";
import { Alert, InputAdornment, MenuItem, Select } from "@mui/material";
import {
  ArrowForward,
  AutoStories,
  ChevronLeft,
  ChevronRight,
  Close,
  GridView,
  LibraryBooks,
  Search,
  Sort,
  ViewList,
} from "@mui/icons-material";
import { useNavigate } from "react-router";
import BookCard from "./BookCard";
import GenreFilter from "./GenreFilter";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import { getBookCover } from "../../assets/books/bookCovers";
import { apiRequest, getApiErrorMessage } from "../../api/client";

// 12 divides evenly into 1, 2, 3 and 4 column grids
const PAGE_SIZE = 12;

// Optional: add Playfair Display from Google Fonts in index.html.
const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

const AVAILABILITY_OPTIONS = [
  { value: "ALL", label: "All books" },
  { value: "AVAILABLE", label: "Available" },
  { value: "CHECKED_OUT", label: "Checked out" },
];

// Newest book in front and centred; the others fan out behind it.
const FAN_POSITIONS = [
  "left-1/2 top-0 z-30 -translate-x-1/2 hover:-translate-y-3",
  "left-[4%] top-[12%] z-10 -rotate-[11deg] hover:-translate-y-3 hover:-rotate-[6deg]",
  "right-[4%] top-[12%] z-20 rotate-[11deg] hover:-translate-y-3 hover:rotate-[6deg]",
];

const getPageItems = (page, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index);
  const items = [0];
  const start = Math.max(1, page - 1);
  const end = Math.min(total - 2, page + 1);
  if (start > 1) items.push("gap-start");
  for (let index = start; index <= end; index += 1) items.push(index);
  if (end < total - 2) items.push("gap-end");
  items.push(total - 1);
  return items;
};

const SkeletonCard = ({ list }) =>
  list ? (
    <div className="flex animate-pulse gap-4 rounded-3xl bg-white p-4 ring-1 ring-slate-100 sm:gap-5 sm:p-5">
      <div className="aspect-[2/3] w-20 shrink-0 rounded-lg bg-slate-200 sm:w-28" />
      <div className="flex-1 space-y-3 py-1">
        <div className="h-4 w-24 rounded-full bg-slate-200" />
        <div className="h-5 w-3/4 rounded-full bg-slate-200" />
        <div className="h-4 w-1/2 rounded-full bg-slate-100" />
        <div className="h-4 w-full rounded-full bg-slate-100" />
      </div>
    </div>
  ) : (
    <div className="animate-pulse overflow-hidden rounded-3xl bg-white ring-1 ring-slate-100">
      <div className="h-56 bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-20 rounded-full bg-slate-200" />
        <div className="h-5 w-4/5 rounded-full bg-slate-200" />
        <div className="h-4 w-1/2 rounded-full bg-slate-100" />
        <div className="h-4 w-full rounded-full bg-slate-100" />
        <div className="h-11 w-full rounded-full bg-slate-100" />
      </div>
    </div>
  );

const BookPage = () => {
  const navigate = useNavigate();
  const [books, setBooks] = React.useState([]);
  const [genres, setGenres] = React.useState([]);
  const [totalBooks, setTotalBooks] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [page, setPage] = React.useState(0);
  const [selectedGenreId, setSelectedGenreId] = React.useState(null);
  const [availabilityFilter, setAvailabilityFilter] = React.useState("ALL");
  const [searchTerm, setSearchTerm] = React.useState("");
  const [sortOption, setSortOption] = React.useState("createdAt-desc");
  const [view, setView] = React.useState("grid");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [genreError, setGenreError] = React.useState("");
  const searchRef = React.useRef(null);
  const firstPageRender = React.useRef(true);

  React.useEffect(() => {
    let active = true;
    apiRequest("/api/genres")
      .then((result) => {
        if (!Array.isArray(result))
          throw new Error("The server returned an invalid genre list.");
        if (active) {
          setGenres(result);
          setGenreError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setGenreError(
            getApiErrorMessage(requestError, "Could not load genres."),
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    const [sortBy, sortDirection] = sortOption.split("-");
    const timeoutId = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          size: String(PAGE_SIZE),
          sortBy,
          sortDirection: sortDirection.toUpperCase(),
          availableOnly: String(availabilityFilter === "AVAILABLE"),
          checkedOutOnly: String(availabilityFilter === "CHECKED_OUT"),
        });
        if (searchTerm.trim()) params.set("searchTerm", searchTerm.trim());
        if (selectedGenreId !== null) {
          params.set("genreId", String(selectedGenreId));
        }
        const result = await apiRequest(`/api/books?${params.toString()}`);

        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid book catalog.");
        }
        if (active) {
          setBooks(
            result.content.map((book) => ({
              ...book,
              coverImageUrl: book.coverImageUrl || getBookCover(book.id),
            })),
          );
          setTotalBooks(result.totalElements || 0);
          setTotalPages(result.totalPages || 0);
        }
      } catch (requestError) {
        if (active) {
          setError(getApiErrorMessage(requestError, "Could not load books."));
          setBooks([]);
          setTotalBooks(0);
          setTotalPages(0);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [availabilityFilter, page, searchTerm, selectedGenreId, sortOption]);

  // Jump back to the top when the page changes (not on first load)
  React.useEffect(() => {
    if (firstPageRender.current) {
      firstPageRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  // Press "/" anywhere to jump to the search box
  React.useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = document.activeElement;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const changeFilter = (update) => {
    setPage(0);
    update();
  };

  const clearFilters = () => {
    setPage(0);
    setSelectedGenreId(null);
    setAvailabilityFilter("ALL");
    setSearchTerm("");
  };

  const hasFilters =
    selectedGenreId !== null ||
    availabilityFilter !== "ALL" ||
    searchTerm.trim() !== "";

  const selectedGenre = genres.find((genre) => genre.id === selectedGenreId);
  const activeFilters = [
    searchTerm.trim() && {
      key: "search",
      label: `“${searchTerm.trim()}”`,
      remove: () => changeFilter(() => setSearchTerm("")),
    },
    selectedGenreId !== null && {
      key: "genre",
      label: selectedGenre?.name || "Genre",
      remove: () => changeFilter(() => setSelectedGenreId(null)),
    },
    availabilityFilter !== "ALL" && {
      key: "availability",
      label: AVAILABILITY_OPTIONS.find(
        (option) => option.value === availabilityFilter,
      )?.label,
      remove: () => changeFilter(() => setAvailabilityFilter("ALL")),
    },
  ].filter(Boolean);

  const heroBooks = books.slice(0, 3);
  const listView = view === "list";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/70">
      {/* ---------------- Hero with search ---------------- */}
      <header className="relative isolate overflow-hidden bg-slate-950 text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {heroBooks[0] && (
            <img
              src={heroBooks[0].coverImageUrl}
              alt=""
              className="h-full w-full scale-125 object-cover opacity-25 blur-3xl saturate-150"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-indigo-950/85 to-purple-950/90" />
          <div className="absolute -left-24 top-0 h-80 w-80 rounded-full bg-indigo-500/25 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-purple-500/25 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          />
        </div>

        <div className="mx-auto grid max-w-screen-2xl items-center gap-8 px-4 pb-14 pt-9 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-[1.25fr_0.75fr] lg:px-8">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-100 ring-1 ring-white/20 backdrop-blur sm:text-sm sm:normal-case sm:tracking-normal">
              <AutoStories sx={{ fontSize: 18 }} />
              ShelfStack catalog
            </span>

            <h1
              style={SERIF}
              className="mt-5 text-[clamp(2.1rem,5.5vw,3.75rem)] font-bold leading-[1.05] tracking-tight"
            >
              Find your next book
              <span className="block bg-gradient-to-r from-indigo-200 via-purple-200 to-amber-100 bg-clip-text italic text-transparent">
                in our collection.
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-300 lg:mx-0">
              Search by title, author, or ISBN, then filter by genre and
              availability.
            </p>

            {/* Search */}
            <div className="group relative mx-auto mt-7 max-w-2xl lg:mx-0">
              <div
                aria-hidden
                className="absolute -inset-1 rounded-full bg-gradient-to-r from-indigo-500/50 to-purple-500/50 opacity-0 blur-lg transition-opacity duration-300 group-focus-within:opacity-100"
              />
              <div className="relative flex items-center rounded-full bg-white shadow-2xl shadow-indigo-950/40 ring-1 ring-white/20">
                <Search className="ml-5 shrink-0 text-indigo-500" />
                <input
                  ref={searchRef}
                  type="search"
                  aria-label="Search books by title, author, or ISBN"
                  placeholder="Search by title, author, or ISBN..."
                  value={searchTerm}
                  onChange={(event) =>
                    changeFilter(() => setSearchTerm(event.target.value))
                  }
                  className="min-w-0 flex-1 bg-transparent px-3 py-4 text-base text-slate-900 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
                />
                {searchTerm ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => changeFilter(() => setSearchTerm(""))}
                    className="mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-indigo-100 hover:text-indigo-700"
                  >
                    <Close sx={{ fontSize: 18 }} />
                  </button>
                ) : (
                  <kbd
                    aria-hidden
                    className="mr-4 hidden rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-400 lg:block"
                  >
                    /
                  </kbd>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs font-semibold text-indigo-100 lg:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                <LibraryBooks sx={{ fontSize: 15 }} />
                {loading && books.length === 0
                  ? "Loading titles…"
                  : `${totalBooks} ${totalBooks === 1 ? "title" : "titles"}`}
              </span>
              {genres.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                  {genres.length} {genres.length === 1 ? "genre" : "genres"}
                </span>
              )}
            </div>
          </div>

          {/* Interactive fan of covers: lift, tilt and open on click */}
          <div className="relative mx-auto hidden h-64 w-full max-w-sm lg:block">
            <div
              aria-hidden
              className="absolute inset-x-8 top-8 h-3/4 rounded-full bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur-3xl"
            />
            {heroBooks.map((book, index) => (
              <button
                key={book.id}
                type="button"
                aria-label={`View ${book.title}`}
                onClick={() => navigateToBookDetails(navigate, book)}
                className={`group absolute w-[34%] cursor-pointer transition-all duration-500 ease-out ${FAN_POSITIONS[index]}`}
              >
                <div className="relative aspect-[2/3]">
                  <img
                    src={book.coverImageUrl}
                    alt={`Cover of ${book.title}`}
                    className="absolute inset-0 h-full w-full rounded-l-sm rounded-r-lg object-cover shadow-[0_25px_50px_-12px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
                  />
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 rounded-l-sm bg-gradient-to-r from-black/45 via-white/10 to-transparent" />
                  <div className="pointer-events-none absolute inset-0 rounded-r-lg bg-gradient-to-tr from-transparent via-transparent to-white/25 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <div
                    className="pointer-events-none absolute -right-1 bottom-1 top-1 w-1 rounded-r-sm"
                    style={PAGE_EDGES}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ---------------- Sticky filter bar ---------------- */}
      <div className="z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl md:sticky md:top-[78px]">
        <div className="mx-auto max-w-screen-2xl space-y-3 px-4 py-3 sm:px-6 lg:px-8">
          <GenreFilter
            onGenreSelect={(genreId) =>
              changeFilter(() => setSelectedGenreId(genreId))
            }
            selectedGenreId={selectedGenreId}
            genres={genres}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="radiogroup"
              aria-label="Filter by availability"
              className="flex w-full rounded-full bg-slate-100 p-1 sm:inline-flex sm:w-auto"
            >
              {AVAILABILITY_OPTIONS.map((option) => {
                const active = availabilityFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() =>
                      changeFilter(() => setAvailabilityFilter(option.value))
                    }
                    className={`flex-1 rounded-full px-3.5 py-1.5 text-sm font-bold transition sm:flex-none ${
                      active
                        ? "bg-white text-indigo-700 shadow-md shadow-indigo-100 ring-1 ring-indigo-100"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <Select
                size="small"
                value={sortOption}
                onChange={(event) => setSortOption(event.target.value)}
                inputProps={{ "aria-label": "Sort books" }}
                startAdornment={
                  <InputAdornment position="start">
                    <Sort fontSize="small" sx={{ color: "primary.main" }} />
                  </InputAdornment>
                }
                sx={{
                  flex: { xs: 1, sm: "0 0 auto" },
                  minWidth: { sm: 190 },
                  borderRadius: 999,
                  bgcolor: "background.paper",
                  fontWeight: 600,
                  fontSize: 14,
                  "& fieldset": { borderColor: "divider" },
                  "&:hover fieldset": { borderColor: "primary.main" },
                  "&.Mui-focused fieldset": {
                    borderColor: "primary.main",
                  },
                }}
              >
                <MenuItem value="title-asc">Title (A-Z)</MenuItem>
                <MenuItem value="title-desc">Title (Z-A)</MenuItem>
                <MenuItem value="author-asc">Author (A-Z)</MenuItem>
                <MenuItem value="author-desc">Author (Z-A)</MenuItem>
                <MenuItem value="createdAt-desc">Newest first</MenuItem>
                <MenuItem value="createdAt-asc">Oldest first</MenuItem>
              </Select>

              <div
                role="radiogroup"
                aria-label="Layout"
                className="flex shrink-0 rounded-full bg-slate-100 p-1"
              >
                {[
                  {
                    value: "grid",
                    label: "Grid view",
                    icon: <GridView fontSize="small" />,
                  },
                  {
                    value: "list",
                    label: "List view",
                    icon: <ViewList fontSize="small" />,
                  },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={view === option.value}
                    aria-label={option.label}
                    title={option.label}
                    onClick={() => setView(option.value)}
                    className={`flex h-8 w-9 items-center justify-center rounded-full transition ${
                      view === option.value
                        ? "bg-white text-indigo-700 shadow-md shadow-indigo-100 ring-1 ring-indigo-100"
                        : "text-slate-400 hover:text-slate-700"
                    }`}
                  >
                    {option.icon}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- Results ---------------- */}
      <div className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {error}
          </Alert>
        )}
        {genreError && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {genreError}
          </Alert>
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className="text-sm font-semibold text-slate-600"
              aria-live="polite"
            >
              {loading
                ? "Loading books..."
                : `Showing ${books.length} of ${totalBooks} books`}
            </p>
            {activeFilters.map((filter) => (
              <span
                key={filter.key}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 py-1 pl-3 pr-1.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100"
              >
                <span className="max-w-[10rem] truncate">{filter.label}</span>
                <button
                  type="button"
                  aria-label={`Remove filter ${filter.label}`}
                  onClick={filter.remove}
                  className="flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-indigo-200"
                >
                  <Close sx={{ fontSize: 14 }} />
                </button>
              </span>
            ))}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-bold text-indigo-600 transition hover:text-purple-600"
            >
              Clear all
            </button>
          )}
        </div>

        {loading ? (
          <div
            className={
              listView
                ? "grid grid-cols-1 gap-4 2xl:grid-cols-2"
                : "grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
            }
            role="status"
            aria-label="Loading books"
          >
            {Array.from({ length: listView ? 6 : 8 }).map((_, index) => (
              <SkeletonCard key={index} list={listView} />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="relative overflow-hidden rounded-3xl border border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/60 px-6 py-16 text-center">
            <div
              aria-hidden
              className="absolute -left-10 -top-10 h-44 w-44 rounded-full bg-indigo-200/40 blur-3xl"
            />
            <div
              aria-hidden
              className="absolute -bottom-12 -right-8 h-48 w-48 rounded-full bg-purple-200/40 blur-3xl"
            />
            <div className="relative">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-200">
                <AutoStories sx={{ fontSize: 32 }} />
              </span>
              <h2
                style={SERIF}
                className="mt-5 text-2xl font-bold text-slate-900"
              >
                {error
                  ? "Books could not be loaded"
                  : "No books match these filters"}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                {error
                  ? "Check that the backend is running, then try again."
                  : "Try another search or clear some filters."}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-purple-200"
              >
                Clear filters
                <ArrowForward sx={{ fontSize: 16 }} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              className={
                listView
                  ? "grid grid-cols-1 gap-4 2xl:grid-cols-2"
                  : "grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4"
              }
            >
              {books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  layout={listView ? "list" : "grid"}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-10 flex items-center justify-center gap-1.5 sm:gap-2"
              >
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((current) => current - 1)}
                  className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-3 text-sm font-bold text-indigo-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-white sm:px-4"
                >
                  <ChevronLeft sx={{ fontSize: 20 }} />
                  <span className="hidden sm:inline">Previous</span>
                </button>

                <span className="px-3 text-sm font-semibold text-slate-600 sm:hidden">
                  Page {page + 1} of {totalPages}
                </span>

                <div className="hidden items-center gap-1.5 sm:flex">
                  {getPageItems(page, totalPages).map((item) =>
                    typeof item === "string" ? (
                      <span
                        key={item}
                        aria-hidden
                        className="w-6 text-center text-slate-400"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        aria-label={`Page ${item + 1}`}
                        aria-current={item === page ? "page" : undefined}
                        onClick={() => setPage(item)}
                        className={`h-10 min-w-10 rounded-full px-3 text-sm font-bold tabular-nums transition ${
                          item === page
                            ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-200"
                            : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700"
                        }`}
                      >
                        {item + 1}
                      </button>
                    ),
                  )}
                </div>

                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="inline-flex h-10 items-center gap-1 rounded-full bg-white px-3 text-sm font-bold text-indigo-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-white sm:px-4"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight sx={{ fontSize: 20 }} />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BookPage;
