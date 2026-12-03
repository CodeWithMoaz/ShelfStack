import React from "react";
import {
  Add,
  Archive,
  AutoStories,
  DeleteForever,
  Edit,
  LibraryBooks,
  MenuBook,
  Refresh,
  Search,
  Unarchive,
} from "@mui/icons-material";
import {
  Alert,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Pagination,
  Select,
  TextField,
  Tooltip,
} from "@mui/material";
import { getBookCover } from "../../../assets/books/bookCovers";
import { apiRequest, getApiErrorMessage } from "../../../api/client";
import { readImageFile } from "../../../utils/profileImage";
import { useNavigate } from "react-router";
import { navigateToBookDetails } from "../../BookDetails/navigateToBookDetails";

const PAGE_SIZE = 10;

const createEmptyBook = () => ({
  title: "",
  author: "",
  isbn: "",
  genreId: "",
  publisher: "",
  publicationDate: "",
  language: "",
  pages: "",
  description: "",
  totalCopies: "1",
  availableCopies: "1",
  price: "",
  coverImageUrl: "",
});

const createEmptyGenre = () => ({
  name: "",
  description: "",
});

const AdminBooks = () => {
  const navigate = useNavigate();
  const [books, setBooks] = React.useState([]);
  const [genres, setGenres] = React.useState([]);
  const [bookStats, setBookStats] = React.useState(null);
  const [archivedBooksTotal, setArchivedBooksTotal] = React.useState(0);
  const [viewMode, setViewMode] = React.useState("active");
  const [page, setPage] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [totalBooks, setTotalBooks] = React.useState(0);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [statsLoading, setStatsLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [genreFilter, setGenreFilter] = React.useState("ALL");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingBook, setEditingBook] = React.useState(null);
  const [draft, setDraft] = React.useState(createEmptyBook);
  const [error, setError] = React.useState("");
  const [genreError, setGenreError] = React.useState("");
  const [genreDialogOpen, setGenreDialogOpen] = React.useState(false);
  const [genreDraft, setGenreDraft] = React.useState(createEmptyGenre);
  const [genreSubmitting, setGenreSubmitting] = React.useState(false);
  const [genreCreateError, setGenreCreateError] = React.useState("");
  const [statsError, setStatsError] = React.useState("");
  const [success, setSuccess] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    apiRequest("/api/genres")
      .then((result) => {
        if (!Array.isArray(result)) {
          throw new Error("The server returned an invalid genre list.");
        }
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
    const params = new URLSearchParams({
      page: String(page),
      size: String(PAGE_SIZE),
      sortBy: "title",
      sortDirection: "ASC",
      active: String(viewMode === "active"),
    });
    if (search.trim()) params.set("searchTerm", search.trim());
    if (genreFilter !== "ALL") params.set("genreId", genreFilter);

    apiRequest(`/api/admin/books?${params.toString()}`)
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid book catalog.");
        }
        if (active) {
          setBooks(result.content);
          setTotalBooks(Number(result.totalElements) || 0);
          setTotalPages(Number(result.totalPages) || 0);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setBooks([]);
          setTotalBooks(0);
          setTotalPages(0);
          setError(getApiErrorMessage(requestError, "Could not load books."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, genreFilter, refreshKey, viewMode]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("/api/books/stats"),
      apiRequest(
        "/api/admin/books?active=false&page=0&size=1&sortBy=title&sortDirection=ASC",
      ),
    ])
      .then(([result, archivedBooks]) => {
        if (
          !Number.isFinite(Number(result?.totalActiveBooks)) ||
          !Number.isFinite(Number(result?.totalAvailableBooks)) ||
          !Number.isFinite(Number(archivedBooks?.totalElements))
        ) {
          throw new Error("The server returned invalid inventory metrics.");
        }
        if (active) {
          setBookStats(result);
          setArchivedBooksTotal(Number(archivedBooks.totalElements));
          setStatsError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setBookStats(null);
          setStatsError(
            getApiErrorMessage(
              requestError,
              "Could not load inventory metrics.",
            ),
          );
        }
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const openBookDialog = (book = null) => {
    setEditingBook(book);
    setDraft(
      book
        ? {
            ...createEmptyBook(),
            ...book,
            genreId: String(book.genreId ?? ""),
            coverImageUrl: book.coverImageUrl || "",
            publicationDate: book.publicationDate || "",
            pages: book.pages == null ? "" : String(book.pages),
            price: book.price == null ? "" : String(book.price),
            totalCopies: String(book.totalCopies ?? 1),
            availableCopies: String(book.availableCopies ?? 0),
          }
        : createEmptyBook(),
    );
    setError("");
    setSuccess("");
    setDialogOpen(true);
  };

  const closeBookDialog = () => {
    if (submitting) return;
    setDialogOpen(false);
    setEditingBook(null);
    setDraft(createEmptyBook());
  };

  const updateDraft = (field) => (event) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }));
  };

  const selectCoverImage = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    try {
      const coverImageUrl = await readImageFile(file, "Book cover");
      setDraft((current) => ({ ...current, coverImageUrl }));
      setError("");
    } catch (fileError) {
      setError(getApiErrorMessage(fileError, "Could not read this cover image."));
    }
  };

  const openGenreDialog = () => {
    setGenreDraft(createEmptyGenre());
    setGenreCreateError("");
    setGenreDialogOpen(true);
  };

  const closeGenreDialog = () => {
    if (genreSubmitting) return;
    setGenreDialogOpen(false);
    setGenreDraft(createEmptyGenre());
    setGenreCreateError("");
  };

  const createGenre = async (event) => {
    event.preventDefault();
    const name = genreDraft.name.trim().replace(/\s+/g, " ");
    const code = name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toUpperCase();

    if (!code) {
      setGenreCreateError("Enter a genre name containing letters or numbers.");
      return;
    }

    setGenreSubmitting(true);
    setGenreCreateError("");
    try {
      const createdGenre = await apiRequest("/api/genres/create", {
        method: "POST",
        body: {
          name,
          code,
          description: genreDraft.description.trim() || null,
          displayOrder: genres.length,
        },
      });
      if (!createdGenre?.id) {
        throw new Error("The server returned an invalid genre.");
      }

      setGenres((current) => [...current, createdGenre]);
      setDraft((current) => ({
        ...current,
        genreId: String(createdGenre.id),
      }));
      setGenreDialogOpen(false);
      setGenreDraft(createEmptyGenre());
    } catch (requestError) {
      setGenreCreateError(
        getApiErrorMessage(requestError, "Could not create this genre."),
      );
    } finally {
      setGenreSubmitting(false);
    }
  };

  const saveBook = async (event) => {
    event.preventDefault();
    const totalCopies = Number(draft.totalCopies);
    const availableCopies = Number(draft.availableCopies);

    if (
      !editingBook &&
      [
        draft.title,
        draft.author,
        draft.isbn,
        draft.genreId,
        draft.publisher,
        draft.publicationDate,
        draft.language,
        draft.pages,
        draft.description,
        draft.totalCopies,
        draft.availableCopies,
        draft.price,
        draft.coverImageUrl,
      ].some((value) => !String(value ?? "").trim())
    ) {
      setError("Complete every field and choose a book cover image.");
      return;
    }

    const pages = Number(draft.pages);
    const price = Number(draft.price);
    if (
      !Number.isInteger(totalCopies) ||
      !Number.isInteger(availableCopies) ||
      totalCopies < (editingBook ? 0 : 1) ||
      availableCopies < 0 ||
      availableCopies > totalCopies ||
      (!editingBook && (!Number.isInteger(pages) || pages < 1)) ||
      (!editingBook && (!Number.isFinite(price) || price < 0))
    ) {
      setError(
        "Enter valid page, price, and copy values. Copies must be whole numbers, and available copies cannot exceed total copies.",
      );
      return;
    }

    const genreId = Number(draft.genreId);
    if (!Number.isInteger(genreId) || genreId <= 0) {
      setError("Choose a valid genre.");
      return;
    }

    const payload = {
      ...editingBook,
      title: draft.title.trim(),
      author: draft.author.trim(),
      isbn: draft.isbn.trim(),
      genreId,
      publisher: draft.publisher.trim() || null,
      publicationDate: draft.publicationDate || null,
      language: draft.language.trim() || null,
      pages: draft.pages ? Number(draft.pages) : null,
      description: draft.description.trim() || null,
      totalCopies,
      availableCopies,
      price: draft.price ? Number(draft.price) : null,
      coverImageUrl: draft.coverImageUrl.trim() || null,
      active: editingBook?.active ?? true,
    };

    setSubmitting(true);
    setError("");
    try {
      await apiRequest(
        editingBook ? `/api/books/${editingBook.id}` : "/api/admin/books",
        {
          method: editingBook ? "PUT" : "POST",
          body: payload,
        },
      );
      setDialogOpen(false);
      setSuccess(
        editingBook
          ? `${draft.title.trim()} was updated.`
          : `${draft.title.trim()} was added to the catalog.`,
      );
      setEditingBook(null);
      setDraft(createEmptyBook());
      setLoading(true);
      setStatsLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not save this book."));
    } finally {
      setSubmitting(false);
    }
  };

  const archiveBook = async (book) => {
    if (
      !window.confirm(
        `Archive "${book.title}" from the catalog? Existing loan history will be preserved.`,
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/books/${book.id}`, { method: "DELETE" });
      setSuccess(
        `${book.title} was archived. It is hidden from readers and remains available in the Admin archive.`,
      );
      setLoading(true);
      setStatsLoading(true);
      setRefreshKey((key) => key + 1);
      if (books.length === 1 && page > 0) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not archive this book."));
    }
  };

  const unarchiveBook = async (book) => {
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/books/${book.id}`, {
        method: "PUT",
        body: { ...book, active: true },
      });
      setSuccess(`${book.title} is visible to readers again.`);
      setLoading(true);
      setStatsLoading(true);
      setRefreshKey((key) => key + 1);
      if (books.length === 1 && page > 0) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not unarchive this book."),
      );
    }
  };

  const permanentlyDeleteBook = async (book) => {
    if (
      !window.confirm(
        `Permanently delete "${book.title}"? This cannot be undone and removes the catalog record.`,
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/books/${book.id}/permanent`, {
        method: "DELETE",
      });
      setSuccess(`${book.title} was permanently deleted.`);
      setLoading(true);
      setStatsLoading(true);
      setRefreshKey((key) => key + 1);
      if (books.length === 1 && page > 0) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Could not permanently delete this book.",
        ),
      );
    }
  };

  const handlePageChange = (event, nextPage) => {
    setLoading(true);
    setPage(nextPage - 1);
  };

  const availableTitles = Number(bookStats?.totalAvailableBooks || 0);
  const activeTitles = Number(bookStats?.totalActiveBooks || 0);
  const unavailableTitles = Math.max(0, activeTitles - availableTitles);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <section className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-xl sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-purple-400/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm font-semibold text-indigo-100">
                <LibraryBooks fontSize="small" />
                Catalog management
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                Shape the shelves
              </h1>
              <p className="mt-3 leading-7 text-indigo-100">
                Add new titles, keep inventory current, and maintain a catalog
                your readers can explore.
              </p>
            </div>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => openBookDialog()}
              sx={{
                alignSelf: "flex-start",
                borderRadius: 2.5,
                px: 2.2,
                py: 1.2,
                textTransform: "none",
                fontWeight: 800,
              }}
            >
              Add a book
            </Button>
          </div>
        </section>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2, borderRadius: 2 }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}
        {success && (
          <Alert
            severity="success"
            sx={{ mb: 2, borderRadius: 2 }}
            onClose={() => setSuccess("")}
          >
            {success}
          </Alert>
        )}
        {genreError && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            {genreError}
          </Alert>
        )}
        {statsError && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
            {statsError}
          </Alert>
        )}

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Active titles",
              value: statsLoading ? "—" : activeTitles,
              helper: "Books listed in the catalog",
              icon: <MenuBook />,
              color: "bg-indigo-50 text-indigo-700",
            },
            {
              label: "Available now",
              value: statsLoading ? "—" : availableTitles,
              helper: "Titles with copies to borrow",
              icon: <AutoStories />,
              color: "bg-emerald-50 text-emerald-700",
            },
            {
              label: "Currently unavailable",
              value: statsLoading ? "—" : unavailableTitles,
              helper: "Active titles with no copies available",
              icon: <LibraryBooks />,
              color: "bg-amber-50 text-amber-700",
            },
            {
              label: "Genres",
              value: genres.length,
              helper: "Categories in your catalog",
              icon: <Search />,
              color: "bg-purple-50 text-purple-700",
            },
          ].map((stat) => (
            <Card
              key={stat.label}
              className="rounded-2xl border border-gray-100 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-gray-500">{stat.label}</p>
                  <p className="mt-2 text-3xl font-extrabold text-gray-900">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{stat.helper}</p>
                </div>
                <span className={`rounded-2xl p-3 ${stat.color}`}>
                  {stat.icon}
                </span>
              </div>
            </Card>
          ))}
        </section>

        <div
          role="tablist"
          aria-label="Book catalog sections"
          className="mb-4 inline-flex rounded-2xl border border-indigo-100 bg-white p-1.5 shadow-sm"
        >
          {[
            {
              id: "active",
              label: "Active catalog",
              count: bookStats?.totalActiveBooks,
              icon: <LibraryBooks fontSize="small" />,
            },
            {
              id: "archived",
              label: "Archive",
              count: archivedBooksTotal,
              icon: <Archive fontSize="small" />,
            },
          ].map((section) => (
            <Button
              key={section.id}
              role="tab"
              aria-selected={viewMode === section.id}
              onClick={() => {
                if (viewMode === section.id) return;
                setViewMode(section.id);
                setPage(0);
                setLoading(true);
                setError("");
                setSuccess("");
              }}
              startIcon={section.icon}
              sx={{
                minHeight: 42,
                borderRadius: 2,
                px: 2,
                textTransform: "none",
                fontWeight: 800,
                color: viewMode === section.id ? "white" : "text.secondary",
                bgcolor: viewMode === section.id ? "#4338ca" : "transparent",
                "&:hover": {
                  bgcolor:
                    viewMode === section.id ? "#3730a3" : "action.hover",
                },
              }}
            >
              {section.label}
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                  viewMode === section.id
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {section.count ?? "—"}
              </span>
            </Button>
          ))}
        </div>

        <Card
          sx={{
            mb: 3,
            overflow: "hidden",
            borderRadius: 3,
            boxShadow: "0 8px 24px rgba(15,23,42,.07)",
          }}
        >
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-lg font-extrabold text-gray-900">
                {viewMode === "archived" ? "Archived books" : "Library catalog"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {totalBooks} {totalBooks === 1 ? "title" : "titles"}{" "}
                {viewMode === "archived" ? "in the archive" : "in the catalog"}
                {search || genreFilter !== "ALL" ? " match your filters" : ""}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <TextField
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                  setLoading(true);
                }}
                placeholder="Search title, author, or ISBN"
                size="small"
                sx={{
                  width: { xs: "100%", sm: 320 },
                  bgcolor: "background.paper",
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search sx={{ color: "text.secondary" }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <FormControl size="small" sx={{ minWidth: 175 }}>
                <InputLabel id="book-genre-filter-label">Genre</InputLabel>
                <Select
                  labelId="book-genre-filter-label"
                  value={genreFilter}
                  label="Genre"
                  onChange={(event) => {
                    setGenreFilter(event.target.value);
                    setPage(0);
                    setLoading(true);
                  }}
                >
                  <MenuItem value="ALL">All genres</MenuItem>
                  {genres.map((genre) => (
                    <MenuItem key={genre.id} value={String(genre.id)}>
                      {genre.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Tooltip title="Refresh catalog">
                <span>
                  <IconButton
                    onClick={() => {
                      setLoading(true);
                      setStatsLoading(true);
                      setRefreshKey((key) => key + 1);
                    }}
                    disabled={loading}
                    aria-label="Refresh catalog"
                    sx={{
                      alignSelf: { xs: "flex-end", sm: "center" },
                      border: "1px solid #e5e7eb",
                      borderRadius: 2,
                    }}
                  >
                    <Refresh />
                  </IconButton>
                </span>
              </Tooltip>
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-600">
            <CircularProgress size={26} />
            <span>Loading catalog...</span>
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white px-6 py-14 text-center shadow-sm">
            <LibraryBooks sx={{ fontSize: 46, color: "#9ca3af" }} />
            <h2 className="mt-3 text-xl font-bold text-gray-900">
              {search || genreFilter !== "ALL"
                ? "No titles match these filters"
                : viewMode === "archived"
                  ? "Your archive is empty"
                  : "Your catalog is ready for its first book"}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {search || genreFilter !== "ALL"
                ? "Try another search or choose a different genre."
                : viewMode === "archived"
                  ? "Archived books will stay here until you restore or permanently delete them."
                  : "Add a title to start building your library collection."}
            </p>
            {viewMode === "active" && !search && genreFilter === "ALL" && (
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => openBookDialog()}
                sx={{ mt: 2.5, borderRadius: 2, textTransform: "none" }}
              >
                Add your first book
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {books.map((book) => {
              const totalCopies = Number(book.totalCopies) || 0;
              const availableCopies = Number(book.availableCopies) || 0;
              const availability = totalCopies
                ? Math.min((availableCopies / totalCopies) * 100, 100)
                : 0;
              const available = availableCopies > 0;
              return (
                <Card
                  key={book.id}
                  className="overflow-hidden rounded-3xl border border-gray-100 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex gap-4 p-4 sm:p-5">
                    <button
                      type="button"
                      aria-label={`View ${book.title}`}
                      onClick={() => navigateToBookDetails(navigate, book)}
                      className="h-36 w-24 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-indigo-50 shadow-md"
                    >
                      <img
                        src={book.coverImageUrl || getBookCover(book.id)}
                        alt={`Cover of ${book.title}`}
                        onError={(event) => {
                          event.currentTarget.src = getBookCover(book.id);
                        }}
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Chip
                          size="small"
                          label={book.genreName || "Uncategorized"}
                          color="primary"
                          variant="outlined"
                        />
                        <Chip
                          size="small"
                          label={
                            viewMode === "archived"
                              ? "Archived"
                              : available
                                ? "Available"
                                : "Checked out"
                          }
                          color={
                            viewMode === "archived"
                              ? "default"
                              : available
                                ? "success"
                                : "warning"
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateToBookDetails(navigate, book)}
                        className="line-clamp-2 text-left text-lg font-extrabold leading-snug text-gray-900 hover:text-indigo-600"
                      >
                        {book.title}
                      </button>
                      <p className="mt-1 truncate text-sm font-medium text-gray-600">
                        {book.author}
                      </p>
                      <p className="mt-2 truncate text-xs text-gray-400">
                        ISBN · {book.isbn}
                      </p>
                      {book.publisher && (
                        <p className="mt-1 truncate text-xs text-gray-500">
                          {book.publisher}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-4 pb-4 sm:px-5">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-500">
                      <span>Copy availability</span>
                      <span className="text-gray-800">
                        {availableCopies} of {totalCopies}
                      </span>
                    </div>
                    <LinearProgress
                      variant="determinate"
                      value={availability}
                      color={availability > 0 ? "success" : "warning"}
                      sx={{ height: 7, borderRadius: 8 }}
                    />
                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                      <span className="text-xs text-gray-400">
                        {book.pages ? `${book.pages} pages` : "Page count n/a"}
                      </span>
                      <div className="flex items-center gap-1">
                        <Tooltip title="Edit book">
                          <IconButton
                            size="small"
                            aria-label={`Edit ${book.title}`}
                            onClick={() => openBookDialog(book)}
                            color="primary"
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {viewMode === "active" ? (
                          <Tooltip title="Archive from readers">
                            <IconButton
                              size="small"
                              aria-label={`Archive ${book.title}`}
                              onClick={() => archiveBook(book)}
                              color="default"
                            >
                              <Archive fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <>
                            <Tooltip title="Make visible to readers again">
                              <IconButton
                                size="small"
                                aria-label={`Unarchive ${book.title}`}
                                onClick={() => unarchiveBook(book)}
                                color="success"
                              >
                                <Unarchive fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Permanently delete">
                              <IconButton
                                size="small"
                                aria-label={`Permanently delete ${book.title}`}
                                onClick={() => permanentlyDeleteBook(book)}
                                color="error"
                              >
                                <DeleteForever fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {totalPages > 1 && !loading && (
          <div className="mt-6 flex justify-center">
            <Pagination
              page={page + 1}
              count={totalPages}
              onChange={handlePageChange}
              color="primary"
              shape="rounded"
              showFirstButton
              showLastButton
            />
          </div>
        )}
      </div>

      <Dialog
        open={dialogOpen}
        onClose={closeBookDialog}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {editingBook ? "Edit catalog entry" : "Add a new title"}
        </DialogTitle>
        <form onSubmit={saveBook}>
          <DialogContent className="grid gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                label="Title"
                value={draft.title}
                onChange={updateDraft("title")}
                required
                fullWidth
              />
              <TextField
                label="Author"
                value={draft.author}
                onChange={updateDraft("author")}
                required
                fullWidth
              />
              <TextField
                label="ISBN"
                value={draft.isbn}
                onChange={updateDraft("isbn")}
                required
                fullWidth
              />
              <div className="flex items-center gap-2">
                <FormControl fullWidth required>
                  <InputLabel id="book-genre-label">Genre</InputLabel>
                  <Select
                    labelId="book-genre-label"
                    label="Genre"
                    value={draft.genreId}
                    onChange={updateDraft("genreId")}
                  >
                    {genres.map((genre) => (
                      <MenuItem key={genre.id} value={String(genre.id)}>
                        {genre.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  type="button"
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={openGenreDialog}
                  sx={{ height: 56, flexShrink: 0, textTransform: "none" }}
                >
                  Add genre
                </Button>
              </div>
              <TextField
                label="Publisher"
                value={draft.publisher}
                onChange={updateDraft("publisher")}
                required={!editingBook}
                fullWidth
              />
              <TextField
                label="Publication date"
                type="date"
                value={draft.publicationDate}
                onChange={updateDraft("publicationDate")}
                required={!editingBook}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
              <TextField
                label="Language"
                value={draft.language}
                onChange={updateDraft("language")}
                required={!editingBook}
              />
              <TextField
                label="Pages"
                type="number"
                value={draft.pages}
                onChange={updateDraft("pages")}
                required={!editingBook}
                slotProps={{
                  htmlInput: { min: editingBook ? 0 : 1, step: 1 },
                }}
              />
              <TextField
                label="Total copies"
                type="number"
                value={draft.totalCopies}
                onChange={updateDraft("totalCopies")}
                required
                slotProps={{ htmlInput: { min: 1, step: 1 } }}
              />
              <TextField
                label="Available copies"
                type="number"
                value={draft.availableCopies}
                onChange={updateDraft("availableCopies")}
                required
                slotProps={{ htmlInput: { min: 0, step: 1 } }}
              />
              <TextField
                label="Price (EGP)"
                type="number"
                value={draft.price}
                onChange={updateDraft("price")}
                required={!editingBook}
                slotProps={{ htmlInput: { min: 0, step: "0.01" } }}
              />
              <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:col-span-2">
                <div>
                  <p className="font-semibold text-gray-900">
                    Book cover{!editingBook && " *"}
                  </p>
                  <p className="text-sm text-gray-600">
                    Choose a PNG or JPEG image from your computer (up to 2 MB).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  {draft.coverImageUrl ? (
                    <img
                      src={draft.coverImageUrl}
                      alt={`${draft.title || "Book"} cover preview`}
                      className="h-40 w-28 rounded-lg object-cover shadow-sm"
                    />
                  ) : editingBook ? (
                    <img
                      src={getBookCover(editingBook.id)}
                      alt={`${draft.title || "Book"} cover preview`}
                      className="h-40 w-28 rounded-lg object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-40 w-28 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white text-center text-xs text-gray-500">
                      No cover selected
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      component="label"
                      type="button"
                      variant="outlined"
                      sx={{ textTransform: "none" }}
                    >
                      Choose image
                      <input
                        hidden
                        type="file"
                        accept="image/png,image/jpeg"
                        onChange={selectCoverImage}
                      />
                    </Button>
                    {draft.coverImageUrl && (
                      <Button
                        type="button"
                        color="inherit"
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            coverImageUrl: "",
                          }))
                        }
                        sx={{ textTransform: "none" }}
                      >
                        Remove image
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <TextField
              label="Description"
              value={draft.description}
              onChange={updateDraft("description")}
              required={!editingBook}
              multiline
              minRows={3}
              fullWidth
            />
            {error && <Alert severity="error">{error}</Alert>}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={closeBookDialog} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitting || genres.length === 0}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              {submitting
                ? "Saving..."
                : editingBook
                  ? "Save changes"
                  : "Add to catalog"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={genreDialogOpen}
        onClose={closeGenreDialog}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Create a genre</DialogTitle>
        <form onSubmit={createGenre}>
          <DialogContent className="grid gap-4">
            <TextField
              label="Genre name"
              value={genreDraft.name}
              onChange={(event) =>
                setGenreDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              required
              autoFocus
              fullWidth
            />
            <TextField
              label="Description"
              value={genreDraft.description}
              onChange={(event) =>
                setGenreDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              multiline
              minRows={2}
              fullWidth
            />
            <p className="text-sm text-gray-500">
              A unique code will be generated from the genre name. The new
              genre will remain available even before books are assigned to it.
            </p>
            {genreCreateError && (
              <Alert severity="error">{genreCreateError}</Alert>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={closeGenreDialog} disabled={genreSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={genreSubmitting || !genreDraft.name.trim()}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              {genreSubmitting ? "Creating..." : "Create genre"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </main>
  );
};

export default AdminBooks;
