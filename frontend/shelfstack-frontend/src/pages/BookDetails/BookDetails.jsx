import React from "react";
import { useNavigate, useParams } from "react-router";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Snackbar,
  Tooltip,
} from "@mui/material";
import {
  Add,
  ArrowBack,
  AutoStories,
  Business,
  CalendarMonth,
  ChevronRight,
  Close,
  Favorite,
  FavoriteBorder,
  LibraryBooks,
  MenuBook,
  Person,
  QrCode2,
  Remove,
  Share,
  Tag,
  Translate,
  WorkspacePremium,
} from "@mui/icons-material";
import { getBookCover } from "../../assets/books/bookCovers";
import {
  apiRequest,
  getApiErrorMessage,
  recordWishlistAvailability,
  readSessionUser,
} from "../../api/client";

/* ------------------------------------------------------------------ */
/* Small presentational helpers                                        */
/* ------------------------------------------------------------------ */

// Optional: add Playfair Display from Google Fonts in index.html for the
// full effect. Without it, the title falls back to an elegant serif.
const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PILL_TONES = {
  glass: "bg-white/15 text-white ring-white/25 backdrop-blur",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  emeraldDark: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amberDark: "bg-amber-400/15 text-amber-200 ring-amber-300/30",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
};

const Pill = ({ tone, children }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ring-1 ${PILL_TONES[tone]}`}
  >
    {children}
  </span>
);

const PulseDot = ({ color = "emerald" }) => (
  <span className="relative flex h-2 w-2">
    <span
      className={`absolute inline-flex h-full w-full rounded-full opacity-75 motion-safe:animate-ping ${
        color === "emerald" ? "bg-emerald-400" : "bg-amber-400"
      }`}
    />
    <span
      className={`relative inline-flex h-2 w-2 rounded-full ${
        color === "emerald" ? "bg-emerald-500" : "bg-amber-500"
      }`}
    />
  </span>
);

const TILE_TONES = {
  indigo: "bg-indigo-50/70 text-indigo-600 ring-indigo-100",
  purple: "bg-purple-50/70 text-purple-600 ring-purple-100",
  emerald: "bg-emerald-50/70 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50/70 text-amber-700 ring-amber-100",
};

const StatTile = ({ icon, label, value, tone, children }) => (
  <div
    className={`min-w-0 rounded-2xl p-2.5 ring-1 transition-transform duration-300 motion-safe:hover:-translate-y-0.5 sm:p-3 ${TILE_TONES[tone]}`}
  >
    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest">
      {icon}
      {label}
    </p>
    <p
      className="mt-1 truncate text-base font-extrabold text-slate-900 sm:text-lg"
      title={String(value)}
    >
      {value}
    </p>
    {children}
  </div>
);

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const isActiveReservation = (reservation) =>
  ["PENDING", "AVAILABLE"].includes(reservation.status);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const BookDetails = () => {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [authDialogOpen, setAuthDialogOpen] = React.useState(false);
  const [synopsisOpen, setSynopsisOpen] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [error, setError] = React.useState("");
  const [actionLoading, setActionLoading] = React.useState(false);
  const [isWishlisted, setIsWishlisted] = React.useState(false);
  const [wishlistStatusLoading, setWishlistStatusLoading] =
    React.useState(false);
  const [membership, setMembership] = React.useState(null);
  const [activeReservations, setActiveReservations] = React.useState([]);
  const [activeLoans, setActiveLoans] = React.useState([]);
  const [membershipLoading, setMembershipLoading] = React.useState(false);
  const [membershipError, setMembershipError] = React.useState("");
  const [copiesToReserve, setCopiesToReserve] = React.useState(1);
  const [usageRefreshKey, setUsageRefreshKey] = React.useState(0);

  /* ---------------- Data loading (unchanged behaviour) ---------------- */

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    apiRequest(`/api/books/${encodeURIComponent(bookId)}`)
      .then((result) => {
        if (!result?.id || !result?.title) {
          throw new Error("The server returned invalid book details.");
        }
        if (active) {
          setBook({
            ...result,
            coverImageUrl: result.coverImageUrl || getBookCover(result.id),
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getApiErrorMessage(requestError, "Could not load this book."),
          );
          setBook(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookId]);

  React.useEffect(() => {
    let active = true;
    if (!readSessionUser()) {
      setMembership(null);
      setActiveReservations([]);
      setActiveLoans([]);
      setMembershipLoading(false);
      return () => {
        active = false;
      };
    }

    setMembershipLoading(true);
    setMembershipError("");
    const subscriptionRequest = apiRequest(
      "/api/subscriptions/user/active",
    ).catch((requestError) => {
      const message = getApiErrorMessage(requestError, "");
      if (/no active subscription found/i.test(message)) return null;
      throw requestError;
    });

    Promise.all([
      subscriptionRequest,
      apiRequest(
        "/api/reservations/my?activeOnly=true&page=0&size=100&sortBy=reservedAt&sortDirection=DESC",
      ),
      apiRequest("/api/book-loans/my?status=CHECKED_OUT&page=0&size=100"),
      apiRequest("/api/book-loans/my?status=OVERDUE&page=0&size=100"),
    ])
      .then(([subscription, reservationPage, checkedOutPage, overduePage]) => {
        if (
          !Array.isArray(reservationPage?.content) ||
          !Array.isArray(checkedOutPage?.content) ||
          !Array.isArray(overduePage?.content)
        ) {
          throw new Error("The server returned invalid borrowing limits.");
        }
        if (active) {
          setMembership(subscription);
          setActiveReservations(reservationPage.content);
          setActiveLoans([...checkedOutPage.content, ...overduePage.content]);
        }
      })
      .catch((requestError) => {
        if (active) {
          setMembership(null);
          setActiveReservations([]);
          setActiveLoans([]);
          setMembershipError(
            getApiErrorMessage(
              requestError,
              "Could not load your membership limits.",
            ),
          );
        }
      })
      .finally(() => {
        if (active) setMembershipLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookId, usageRefreshKey]);

  React.useEffect(() => {
    let active = true;
    setIsWishlisted(false);

    if (!readSessionUser()) {
      setWishlistStatusLoading(false);
      return () => {
        active = false;
      };
    }

    setWishlistStatusLoading(true);
    apiRequest("/api/wishlist/my-wishlist?page=0&size=100")
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid wishlist.");
        }
        if (active) {
          setIsWishlisted(
            result.content.some(
              (item) => Number(item.book?.id) === Number(bookId),
            ),
          );
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getApiErrorMessage(
              requestError,
              "Could not check your wishlist status.",
            ),
          );
        }
      })
      .finally(() => {
        if (active) setWishlistStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookId]);

  React.useEffect(() => {
    setCopiesToReserve(1);
  }, [bookId]);

  /* ---------------- Derived values ---------------- */

  const availableCopies = Number(book?.availableCopies) || 0;
  const totalCopies = Number(book?.totalCopies) || 0;
  const available = availableCopies > 0;
  const signedIn = Boolean(readSessionUser());
  const currentBookId = Number(book?.id);

  const activeBookReservations = activeReservations
    .filter(
      (reservation) =>
        Number(reservation.bookId) === currentBookId &&
        isActiveReservation(reservation),
    )
    .reduce(
      (total, reservation) => total + Number(reservation.quantity || 1),
      0,
    );
  const activeBookLoans = activeLoans.filter(
    (loan) => Number(loan.bookId) === currentBookId,
  ).length;
  const activeReservationCopies = activeReservations
    .filter(isActiveReservation)
    .reduce(
      (total, reservation) => total + Number(reservation.quantity || 1),
      0,
    );
  const maxReservationsAllowed = Number(
    membership?.maxReservationsAllowed || 0,
  );
  const maxCopiesPerBook = Number(membership?.maxCopiesPerBook || 0);
  const maxReservableCopies = membership
    ? Math.max(
        0,
        Math.min(
          maxReservationsAllowed - activeReservationCopies,
          maxCopiesPerBook - activeBookReservations - activeBookLoans,
          totalCopies,
          availableCopies,
        ),
      )
    : 0;

  const availabilityPercent =
    totalCopies > 0 ? Math.round((availableCopies / totalCopies) * 100) : 0;
  const allowancePercent =
    maxReservationsAllowed > 0
      ? Math.min(
          100,
          Math.round((activeReservationCopies / maxReservationsAllowed) * 100),
        )
      : 0;
  const description = book?.description || "";
  const longDescription = description.length > 220;
  const stepperDisabled = membershipLoading || maxReservableCopies < 1;

  // Keep the selected quantity inside the allowance after limits refresh.
  React.useEffect(() => {
    setCopiesToReserve((current) =>
      Math.min(Math.max(1, current), Math.max(1, maxReservableCopies)),
    );
  }, [maxReservableCopies]);

  /* ---------------- Handlers ---------------- */

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(readSessionUser() ? "/books" : "/");
    }
  };

  const requireAuthentication = () => {
    if (!readSessionUser()) {
      setAuthDialogOpen(true);
      return false;
    }
    return true;
  };

  const handleWishlist = () => {
    if (!requireAuthentication()) return;
    setActionLoading(true);
    setError("");
    const removing = isWishlisted;
    const request = removing
      ? apiRequest(`/api/wishlist/remove/${book.id}`, { method: "DELETE" })
      : apiRequest(`/api/wishlist/add/${book.id}`, { method: "POST" });

    request
      .then((wishlistItem) => {
        setIsWishlisted(!removing);
        setNotice(
          removing ? "Removed from your wishlist." : "Added to your wishlist.",
        );
        if (!removing) {
          try {
            recordWishlistAvailability(wishlistItem);
          } catch (trackingError) {
            setError(
              `Added to your wishlist, but availability notifications could not be enabled: ${getApiErrorMessage(
                trackingError,
                "Could not save availability tracking.",
              )}`,
            );
          }
        }
      })
      .catch((requestError) => {
        setError(
          getApiErrorMessage(requestError, "Could not update your wishlist."),
        );
      })
      .finally(() => {
        setActionLoading(false);
      });
  };

  const handleReservation = async () => {
    if (!available) {
      setError(
        "No copies are currently available. Add this book to your wishlist.",
      );
      return;
    }
    if (!requireAuthentication()) return;
    if (!membership) {
      navigate("/subscriptions");
      return;
    }
    if (copiesToReserve < 1 || copiesToReserve > maxReservableCopies) {
      setError("Choose a quantity within your remaining plan allowance.");
      return;
    }
    setActionLoading(true);
    setError("");
    try {
      await apiRequest("/api/reservations", {
        method: "POST",
        body: { bookId: book.id, quantity: copiesToReserve },
      });
      setUsageRefreshKey((key) => key + 1);
      setNotice(
        `Reservation for ${copiesToReserve} ${
          copiesToReserve === 1 ? "copy" : "copies"
        } submitted. Library staff will review it and create your loan${
          copiesToReserve === 1 ? "" : "s"
        }.`,
      );
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not reserve this book."),
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: book.title, url });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setNotice("Book link copied.");
        return;
      }
      setError("Link sharing isn’t available in this browser.");
    } catch (shareError) {
      if (shareError?.name !== "AbortError") {
        setError("Could not share this book.");
      }
    }
  };

  /* ---------------- Loading & empty states ---------------- */

  if (loading) {
    return (
      <main className="relative flex h-[100dvh] flex-col overflow-hidden bg-slate-950">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-slate-950 to-purple-950" />
        <div className="relative grid flex-1 place-items-center">
          <div className="flex flex-col items-center gap-5">
            <div className="h-44 w-28 animate-pulse rounded-lg bg-gradient-to-br from-indigo-500/40 to-purple-500/30 shadow-2xl ring-1 ring-white/10" />
            <div className="h-3 w-40 animate-pulse rounded-full bg-white/10" />
            <p className="text-sm tracking-wide text-slate-400">
              Opening the book…
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (!book) {
    return (
      <main className="relative flex h-[100dvh] items-center justify-center overflow-hidden bg-slate-950 p-6">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-slate-950 to-purple-950" />
        <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative max-w-md rounded-3xl bg-white/10 p-8 text-center shadow-2xl ring-1 ring-white/15 backdrop-blur-xl">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
            <MenuBook />
          </span>
          <h1 style={SERIF} className="mt-5 text-2xl font-bold text-white">
            {error ? "Unable to load book" : "Book not found"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            {error || "This book is not available in the catalog."}
          </p>
          <Button
            variant="contained"
            onClick={() => navigate("/books")}
            sx={{
              mt: 3,
              borderRadius: 999,
              px: 3,
              textTransform: "none",
              fontWeight: 700,
              background: "linear-gradient(135deg, #6366f1 0%, #9333ea 100%)",
            }}
          >
            Browse books
          </Button>
        </div>
      </main>
    );
  }

  /* ---------------- Reusable heading (dark on mobile band, light on desktop sheet) ---------------- */

  const renderHeading = (dark) => (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        {book.genreName && (
          <Pill tone={dark ? "glass" : "indigo"}>{book.genreName}</Pill>
        )}
        <Pill
          tone={
            available
              ? dark
                ? "emeraldDark"
                : "emerald"
              : dark
                ? "amberDark"
                : "amber"
          }
        >
          <PulseDot color={available ? "emerald" : "amber"} />
          {available ? "Available now" : "Currently borrowed"}
        </Pill>
      </div>
      <h1
        style={SERIF}
        className={`mt-2 line-clamp-2 font-bold leading-[1.1] tracking-tight ${
          dark
            ? "text-2xl text-white drop-shadow sm:text-3xl"
            : "text-slate-900 lg:text-[clamp(1.6rem,4.4vh,3.1rem)]"
        }`}
        title={book.title}
      >
        {book.title}
      </h1>
      <p
        className={`mt-1.5 flex min-w-0 items-center gap-1.5 text-sm sm:text-base ${
          dark ? "text-slate-300" : "text-slate-500"
        }`}
      >
        <Person sx={{ fontSize: 18, color: dark ? "#a5b4fc" : "#356348" }} />
        <span className="shrink-0">by</span>
        <span
          className={`truncate font-semibold ${
            dark ? "text-white" : "text-slate-800"
          }`}
        >
          {book.author}
        </span>
      </p>
    </div>
  );

  const vGap = "mt-4 lg:mt-[clamp(0.75rem,2.2vh,1.75rem)]";

  /* ---------------- Page ---------------- */

  return (
    <main className="relative flex h-[100dvh] flex-col overflow-hidden bg-slate-950">
      {/* Ambient backdrop generated from the cover */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src={book.coverImageUrl}
          alt=""
          className="h-full w-full scale-125 object-cover opacity-40 blur-3xl saturate-150"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-indigo-950/75 to-purple-950/85" />
        <div className="absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={goBack}
          className="flex shrink-0 items-center gap-2.5 text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-950/50 ring-1 ring-white/20">
            <MenuBook fontSize="small" />
          </span>
          <span className="text-base font-extrabold tracking-tight">
            ShelfStack
          </span>
        </button>

        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 flex-1 items-center justify-center gap-1.5 text-sm text-slate-400 md:flex"
        >
          <button
            type="button"
            onClick={() => navigate("/books")}
            className="transition-colors hover:text-white"
          >
            Catalog
          </button>
          {book.genreName && (
            <>
              <ChevronRight sx={{ fontSize: 16 }} />
              <span className="shrink-0">{book.genreName}</span>
            </>
          )}
          <ChevronRight sx={{ fontSize: 16 }} />
          <span className="max-w-xs truncate font-medium text-slate-100">
            {book.title}
          </span>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <Tooltip title="Share this book">
            <IconButton
              onClick={handleShare}
              aria-label="Share this book"
              sx={{
                color: "rgba(255,255,255,0.85)",
                bgcolor: "rgba(255,255,255,0.08)",
                "&:hover": { bgcolor: "rgba(255,255,255,0.16)" },
              }}
              size="small"
            >
              <Share fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            startIcon={<ArrowBack />}
            onClick={goBack}
            size="small"
            sx={{
              color: "white",
              textTransform: "none",
              fontWeight: 700,
              borderRadius: 999,
              px: 2,
              bgcolor: "rgba(255,255,255,0.08)",
              "&:hover": { bgcolor: "rgba(255,255,255,0.16)" },
            }}
          >
            Back
          </Button>
        </div>
      </header>

      {/* Body: one screen, no page scroll */}
      <div className="relative z-10 grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1">
        {/* Cover showcase */}
        <section className="flex min-w-0 items-end gap-4 px-4 pb-8 pt-1 sm:gap-6 sm:px-6 lg:flex-col lg:items-center lg:justify-center lg:gap-[clamp(1rem,3vh,2rem)] lg:p-8">
          <div className="group relative shrink-0 [perspective:1200px]">
            <div
              aria-hidden
              className="absolute -inset-6 -z-10 rounded-full bg-indigo-400/30 opacity-70 blur-3xl transition-opacity duration-700 group-hover:opacity-100"
            />
            <div className="relative aspect-[2/3] w-24 transition-transform duration-700 ease-out [transform-style:preserve-3d] motion-safe:group-hover:[transform:rotateY(-16deg)_rotateX(4deg)] sm:w-28 lg:h-[min(56dvh,30rem)] lg:w-auto">
              <img
                src={book.coverImageUrl}
                alt={`Cover of ${book.title}`}
                className="absolute inset-0 h-full w-full rounded-l-sm rounded-r-lg object-cover shadow-[0_30px_60px_-15px_rgba(0,0,0,0.75)] ring-1 ring-white/20"
              />
              {/* Spine shading */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-3 rounded-l-sm bg-gradient-to-r from-black/45 via-white/10 to-transparent lg:w-4" />
              {/* Gloss sweep on hover */}
              <div className="pointer-events-none absolute inset-0 rounded-r-lg bg-gradient-to-tr from-transparent via-transparent to-white/25 opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
              {/* Page edges */}
              <div
                className="pointer-events-none absolute -right-1.5 bottom-1 top-1 w-1.5 rounded-r-sm"
                style={{
                  background:
                    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
                }}
              />
            </div>
          </div>

          {/* Mobile / tablet: title sits beside the cover */}
          <div className="min-w-0 flex-1 pb-1 lg:hidden">
            {renderHeading(true)}
          </div>

          {/* Desktop caption */}
          <div className="hidden items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white/90 ring-1 ring-white/15 backdrop-blur lg:flex">
            <AutoStories fontSize="small" />
            ShelfStack catalog
            <span className="text-white/40">·</span>
            <span className="tabular-nums text-white/70">#{book.id}</span>
          </div>
        </section>

        {/* Details sheet */}
        <section className="relative -mt-4 flex min-h-0 flex-col rounded-t-[28px] bg-white shadow-2xl lg:my-4 lg:mr-4 lg:mt-4 lg:rounded-[28px]">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 [scrollbar-width:thin] sm:px-8 lg:px-10 lg:pt-[clamp(1rem,3.5vh,2.5rem)] xl:px-12">
            <div className="hidden lg:block">{renderHeading(false)}</div>

            {/* Synopsis */}
            <div className="lg:mt-[clamp(0.75rem,2.2vh,1.75rem)]">
              <p className="line-clamp-3 text-sm leading-6 text-slate-600 sm:text-[15px] [@media(min-height:900px)]:line-clamp-4">
                {description ||
                  "No synopsis is available for this edition yet."}
              </p>
              {longDescription && (
                <button
                  type="button"
                  onClick={() => setSynopsisOpen(true)}
                  className="mt-1 text-sm font-semibold text-indigo-600 transition-colors hover:text-purple-600"
                >
                  Read full synopsis →
                </button>
              )}
            </div>

            {/* Stats */}
            <div
              className={`${vGap} grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3`}
            >
              <StatTile
                tone="indigo"
                label="Copies"
                icon={<LibraryBooks sx={{ fontSize: 14 }} />}
                value={`${availableCopies} / ${totalCopies}`}
              >
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-indigo-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700"
                    style={{ width: `${availabilityPercent}%` }}
                  />
                </div>
              </StatTile>
              <StatTile
                tone="purple"
                label="Pages"
                icon={<MenuBook sx={{ fontSize: 14 }} />}
                value={book.pages || "—"}
              />
              <StatTile
                tone="emerald"
                label="Language"
                icon={<Translate sx={{ fontSize: 14 }} />}
                value={book.language || "English"}
              />
              <StatTile
                tone="amber"
                label="Published"
                icon={<CalendarMonth sx={{ fontSize: 14 }} />}
                value={formatDate(book.publicationDate)}
              />
            </div>

            {/* Edition meta */}
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 border-b border-dashed border-slate-200 pb-3 text-sm">
              <div className="flex min-w-0 items-center gap-1.5">
                <QrCode2 sx={{ fontSize: 16, color: "#94a3b8" }} />
                <dt className="text-slate-400">ISBN</dt>
                <dd className="truncate font-semibold text-slate-700">
                  {book.isbn || "Demo edition"}
                </dd>
              </div>
              <div className="flex min-w-0 items-center gap-1.5">
                <Business sx={{ fontSize: 16, color: "#94a3b8" }} />
                <dt className="text-slate-400">Publisher</dt>
                <dd className="truncate font-semibold text-slate-700">
                  {book.publisher || "ShelfStack Library"}
                </dd>
              </div>
              <div className="flex items-center gap-1.5 lg:hidden">
                <Tag sx={{ fontSize: 16, color: "#94a3b8" }} />
                <dt className="text-slate-400">ID</dt>
                <dd className="font-semibold tabular-nums text-slate-700">
                  #{book.id}
                </dd>
              </div>
            </dl>

            {/* Reservation allowance */}
            {available && signedIn && (
              <div
                className={`${vGap} mb-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-3.5 sm:p-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                      <WorkspacePremium
                        sx={{ fontSize: 18, color: "#7c3aed" }}
                      />
                      Your reservation allowance
                    </p>
                    {membershipLoading ? (
                      <div className="mt-2 space-y-1.5">
                        <div className="h-2 w-48 animate-pulse rounded-full bg-indigo-100" />
                        <div className="h-2 w-32 animate-pulse rounded-full bg-indigo-100" />
                      </div>
                    ) : membership ? (
                      <>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-indigo-100 sm:w-36">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700"
                              style={{ width: `${allowancePercent}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-slate-600">
                            {activeReservationCopies}/{maxReservationsAllowed}{" "}
                            used
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-indigo-700">
                          {activeBookLoans + activeBookReservations} of{" "}
                          {maxCopiesPerBook} copies of this title already
                          reserved or on loan.
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 text-sm text-amber-700">
                        Choose a membership plan to reserve books.
                      </p>
                    )}
                  </div>

                  {membership && (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-xl border border-slate-200 bg-white shadow-sm">
                        <IconButton
                          size="small"
                          aria-label="Fewer copies"
                          onClick={() =>
                            setCopiesToReserve((value) =>
                              Math.max(1, value - 1),
                            )
                          }
                          disabled={stepperDisabled || copiesToReserve <= 1}
                        >
                          <Remove fontSize="small" />
                        </IconButton>
                        <span
                          className="w-8 text-center text-base font-extrabold tabular-nums text-slate-900"
                          aria-live="polite"
                          aria-label={`${copiesToReserve} copies selected`}
                        >
                          {copiesToReserve}
                        </span>
                        <IconButton
                          size="small"
                          aria-label="More copies"
                          onClick={() =>
                            setCopiesToReserve((value) =>
                              Math.min(maxReservableCopies, value + 1),
                            )
                          }
                          disabled={
                            stepperDisabled ||
                            copiesToReserve >= maxReservableCopies
                          }
                        >
                          <Add fontSize="small" />
                        </IconButton>
                      </div>
                      <span className="text-xs text-slate-500">
                        max {maxReservableCopies}
                      </span>
                    </div>
                  )}
                </div>
                {membershipError && (
                  <Alert severity="error" sx={{ mt: 1.5, py: 0 }}>
                    {membershipError}
                  </Alert>
                )}
              </div>
            )}

            {!available && (
              <div
                className={`${vGap} mb-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-3.5 sm:p-4`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
                  <FavoriteBorder fontSize="small" />
                </span>
                <p className="text-sm leading-6 text-amber-900">
                  All copies are out right now. Add this book to your wishlist
                  and we’ll notify you when it’s back on the shelf.
                </p>
              </div>
            )}

            {available && !signedIn && (
              <p className={`${vGap} mb-4 text-sm text-slate-500`}>
                Sign in to reserve copies. A librarian approves each reservation
                and creates your loan.
              </p>
            )}
          </div>

          {/* Action bar — always visible */}
          <div className="shrink-0 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur sm:px-8 lg:rounded-b-[28px] lg:px-10 lg:py-4 xl:px-12">
            <div className="flex items-center gap-2 sm:gap-3">
              {available && (
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<CalendarMonth />}
                  onClick={handleReservation}
                  disabled={
                    actionLoading ||
                    membershipLoading ||
                    Boolean(membershipError) ||
                    (signedIn && membership !== null && maxReservableCopies < 1)
                  }
                  sx={{
                    flex: { xs: 1, sm: "0 0 auto" },
                    px: 3,
                    py: 1.3,
                    borderRadius: 999,
                    textTransform: "none",
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                    background:
                      "linear-gradient(135deg, #6366f1 0%, #9333ea 100%)",
                    boxShadow: "0 12px 24px -10px rgba(99,102,241,0.65)",
                    transition: "transform .2s, box-shadow .2s",
                    "&:hover": {
                      transform: "translateY(-1px)",
                      boxShadow: "0 16px 30px -10px rgba(147,51,234,0.7)",
                    },
                  }}
                >
                  {actionLoading
                    ? "Please wait..."
                    : signedIn && !membership
                      ? "Choose a plan to reserve"
                      : `Reserve ${copiesToReserve} ${
                          copiesToReserve === 1 ? "copy" : "copies"
                        }`}
                </Button>
              )}

              <Button
                variant={isWishlisted || !available ? "contained" : "outlined"}
                size="large"
                startIcon={
                  isWishlisted ? (
                    <Favorite
                      sx={{
                        color: "#dc2626",
                        stroke: "#fff",
                        strokeWidth: 1.5,
                      }}
                    />
                  ) : available ? (
                    <FavoriteBorder />
                  ) : (
                    <Favorite />
                  )
                }
                onClick={handleWishlist}
                aria-label={
                  isWishlisted
                    ? "Remove this book from your wishlist"
                    : `Add ${book.title} to your wishlist`
                }
                title={
                  isWishlisted
                    ? "Click to remove from your wishlist"
                    : "Add to wishlist"
                }
                disabled={actionLoading || wishlistStatusLoading}
                sx={{
                  flex: available ? "0 0 auto" : 1,
                  px: { xs: 2, sm: 3 },
                  py: 1.3,
                  borderRadius: 999,
                  textTransform: "none",
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                  ...(isWishlisted
                    ? {
                        color: "#fff",
                        backgroundColor: "#b91c1c",
                        border: "2px solid #fff",
                        boxShadow: "0 12px 24px -10px rgba(185,28,28,.55)",
                        "&:hover": {
                          backgroundColor: "#991b1b",
                          borderColor: "#fff",
                        },
                      }
                    : available
                      ? {
                          color: "error.main",
                          borderColor: "error.light",
                          "&:hover": {
                            borderColor: "error.main",
                            bgcolor: "action.hover",
                          },
                        }
                      : {
                          background:
                            "linear-gradient(135deg, #356348 0%, #b76c3e 100%)",
                          boxShadow: "0 12px 24px -10px rgba(183,108,62,0.6)",
                        }),
                }}
              >
                <span className="sm:hidden">
                  {isWishlisted
                    ? "Added"
                    : available
                      ? "Save"
                      : "Add to wishlist"}
                </span>
                <span className="hidden sm:inline">
                  {isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                </span>
              </Button>

              <Button
                variant="text"
                size="large"
                startIcon={<LibraryBooks />}
                onClick={() => navigate("/books")}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  px: 2,
                  py: 1.3,
                  borderRadius: 999,
                  textTransform: "none",
                  fontWeight: 700,
                  color: "text.secondary",
                }}
              >
                Browse
              </Button>

              {available && (
                <p className="ml-auto hidden max-w-[14rem] text-right text-xs leading-5 text-slate-400 2xl:block">
                  A librarian approves your reservation and creates the loan.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Full synopsis */}
      <Dialog
        open={synopsisOpen}
        onClose={() => setSynopsisOpen(false)}
        maxWidth="sm"
        fullWidth
        aria-labelledby="synopsis-title"
        slotProps={{ paper: { sx: { borderRadius: 4 } } }}
      >
        <DialogTitle
          id="synopsis-title"
          sx={{ pr: 6, ...SERIF, fontWeight: 700 }}
        >
          {book.title}
          <IconButton
            aria-label="Close synopsis"
            onClick={() => setSynopsisOpen(false)}
            sx={{ position: "absolute", right: 12, top: 12 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <p className="whitespace-pre-line text-[15px] leading-7 text-slate-600">
            {description}
          </p>
        </DialogContent>
      </Dialog>

      {/* Auth prompt */}
      <Dialog
        open={authDialogOpen}
        onClose={() => setAuthDialogOpen(false)}
        aria-labelledby="auth-title"
        slotProps={{ paper: { sx: { borderRadius: 4 } } }}
      >
        <DialogTitle id="auth-title" sx={{ fontWeight: 800 }}>
          Sign in to continue
        </DialogTitle>
        <DialogContent>
          <p className="max-w-sm text-sm leading-6 text-slate-600">
            Create an account or sign in to reserve books and build your
            wishlist.
          </p>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setAuthDialogOpen(false)}
            sx={{ textTransform: "none", color: "text.secondary" }}
          >
            Not now
          </Button>
          <Button
            onClick={() => navigate("/login")}
            sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999 }}
          >
            Sign in
          </Button>
          <Button
            variant="contained"
            onClick={() => navigate("/register")}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: 999,
              background: "linear-gradient(135deg, #6366f1 0%, #9333ea 100%)",
            }}
          >
            Create account
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={3000}
        onClose={() => setNotice("")}
        message={notice}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      />
      <Snackbar
        open={Boolean(error)}
        autoHideDuration={4000}
        onClose={() => setError("")}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity="error" variant="filled" onClose={() => setError("")}>
          {error}
        </Alert>
      </Snackbar>
    </main>
  );
};

export default BookDetails;
