import React from "react";
import { useNavigate } from "react-router";
import tabs from "./tabs";
import MyReservationCard from "./MyReservationCard";
import {
  AccessAlarm,
  ArrowForward,
  AutoStories,
  Book,
  CalendarToday,
  ChevronLeft,
  ChevronRight,
} from "@mui/icons-material";
import { Alert, Snackbar } from "@mui/material";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import { getBookCover } from "../../assets/books/bookCovers";
import { apiRequest, getApiErrorMessage } from "../../api/client";

// Optional: add Playfair Display from Google Fonts in index.html.
const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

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

const StatTile = ({ label, value, max, icon, tint }) => (
  <div className="rounded-3xl bg-white p-3 shadow-lg shadow-indigo-950/10 ring-1 ring-slate-100 transition hover:-translate-y-0.5 sm:p-4">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="order-2 min-w-0 sm:order-1">
        <p className="text-xs font-semibold leading-4 text-slate-500 sm:text-sm">
          {label}
        </p>
        <p
          style={SERIF}
          className="mt-0.5 text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {value}
          {max != null && (
            <span className="ml-1 text-sm font-semibold text-slate-400 sm:text-base">
              / {max}
            </span>
          )}
        </p>
      </div>
      <span
        className={`order-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-white shadow-md sm:order-2 sm:h-11 sm:w-11 ${tint}`}
      >
        {icon}
      </span>
    </div>
  </div>
);

const SkeletonCard = () => (
  <div className="animate-pulse overflow-hidden rounded-3xl bg-white ring-1 ring-slate-100">
    <div className="h-1.5 bg-slate-200" />
    <div className="p-5">
      <div className="h-5 w-28 rounded-full bg-slate-200" />
      <div className="mt-4 flex gap-4">
        <div className="h-[96px] w-16 shrink-0 rounded-lg bg-slate-200" />
        <div className="flex-1 space-y-2.5">
          <div className="h-5 w-4/5 rounded-full bg-slate-200" />
          <div className="h-4 w-1/2 rounded-full bg-slate-100" />
        </div>
      </div>
      <div className="mt-4 h-20 rounded-2xl bg-slate-100" />
      <div className="mt-4 h-10 rounded-full bg-slate-100" />
    </div>
  </div>
);

const MyReservation = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = React.useState(0);
  const [reservations, setReservations] = React.useState([]);
  const [totalReservations, setTotalReservations] = React.useState(0);
  const [page, setPage] = React.useState(0);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [actionError, setActionError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [activeCopies, setActiveCopies] = React.useState(0);
  const [readyCopies, setReadyCopies] = React.useState(0);
  const [maxReservationsAllowed, setMaxReservationsAllowed] =
    React.useState(null);
  const [limitsError, setLimitsError] = React.useState("");
  const firstPageRender = React.useRef(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/reservations/my?page=${page}&size=20`)
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid reservation list.");
        }
        if (active) {
          setReservations(result.content);
          setTotalReservations(result.totalElements || 0);
          setTotalPages(result.totalPages || 0);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setReservations([]);
          setTotalReservations(0);
          setTotalPages(0);
          setError(
            getApiErrorMessage(requestError, "Could not load reservations."),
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

  React.useEffect(() => {
    let active = true;
    const subscriptionRequest = apiRequest(
      "/api/subscriptions/user/active",
    ).catch((requestError) => {
      const message = getApiErrorMessage(requestError, "");
      if (/no active subscription found/i.test(message)) return null;
      throw requestError;
    });

    Promise.all([
      apiRequest(
        "/api/reservations/my?activeOnly=true&page=0&size=100&sortBy=reservedAt&sortDirection=DESC",
      ),
      subscriptionRequest,
    ])
      .then(([activePage, subscription]) => {
        if (!Array.isArray(activePage?.content)) {
          throw new Error("The server returned invalid reservation limits.");
        }
        if (active) {
          setActiveCopies(
            activePage.content.reduce(
              (total, reservation) => total + Number(reservation.quantity || 1),
              0,
            ),
          );
          setReadyCopies(
            activePage.content
              .filter((reservation) => reservation.status === "AVAILABLE")
              .reduce(
                (total, reservation) =>
                  total + Number(reservation.quantity || 1),
                0,
              ),
          );
          setMaxReservationsAllowed(
            subscription?.maxReservationsAllowed ?? null,
          );
          setLimitsError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setLimitsError(
            getApiErrorMessage(
              requestError,
              "Could not load your reservation allowance.",
            ),
          );
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // Jump back to the top when the page changes (not on first load)
  React.useEffect(() => {
    if (firstPageRender.current) {
      firstPageRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const cancelReservation = async (reservationId) => {
    setActionError("");
    try {
      await apiRequest(`/api/reservations/${reservationId}`, {
        method: "DELETE",
      });
      setRefreshKey((current) => current + 1);
      setNotice("Your reservation has been cancelled.");
      return true;
    } catch (requestError) {
      setActionError(
        getApiErrorMessage(requestError, "Could not cancel this reservation."),
      );
      return false;
    }
  };

  const selectedStatuses = tabs[activeTab].value;
  const filteredReservations =
    selectedStatuses === null
      ? reservations
      : reservations.filter((r) => selectedStatuses.includes(r.status));

  const state = {
    total: totalReservations,
    active: activeCopies,
    available: readyCopies,
  };

  // Up to three different titles for the cover fan in the hero
  const heroReservations = [
    ...new Map(reservations.map((r) => [r.bookId, r])).values(),
  ].slice(0, 3);
  const getCover = (r) => r.bookCoverImage || getBookCover(r.bookId);
  const reservedPercent = maxReservationsAllowed
    ? Math.min((activeCopies / maxReservationsAllowed) * 100, 100)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/70">
      {/* ---------------- Hero ---------------- */}
      <header className="relative isolate overflow-hidden bg-slate-950 pb-10 text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {heroReservations[0] && (
            <img
              src={getCover(heroReservations[0])}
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
              ShelfStack reservations
            </span>

            <h1
              style={SERIF}
              className="mt-5 text-[clamp(2.1rem,5.5vw,3.75rem)] font-bold leading-[1.05] tracking-tight"
            >
              Books waiting for you
              <span className="block bg-gradient-to-r from-indigo-200 via-purple-200 to-amber-100 bg-clip-text italic text-transparent">
                in the reading queue.
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-300 lg:mx-0">
              Track each requested copy and your plan’s reservation capacity.
            </p>

            {maxReservationsAllowed != null && (
              <div className="mx-auto mt-7 max-w-md rounded-3xl bg-white/10 px-5 py-4 text-left ring-1 ring-white/20 backdrop-blur lg:mx-0">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="text-indigo-200">Copies reserved</span>
                  <span>
                    {activeCopies} / {maxReservationsAllowed}
                  </span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-300 to-purple-300 transition-all duration-500"
                    style={{ width: `${reservedPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Fan of covers: lift, tilt and open on click */}
          {heroReservations.length > 0 && (
            <div className="relative mx-auto hidden h-64 w-full max-w-sm lg:block">
              <div
                aria-hidden
                className="absolute inset-x-8 top-8 h-3/4 rounded-full bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur-3xl"
              />
              {heroReservations.map((reservation, index) => (
                <button
                  key={reservation.bookId}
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
                  className={`group absolute w-[34%] cursor-pointer transition-all duration-500 ease-out ${FAN_POSITIONS[index]}`}
                >
                  <div className="relative aspect-[2/3]">
                    <img
                      src={getCover(reservation)}
                      alt={`Cover of ${reservation.bookTitle}`}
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
          )}
        </div>
      </header>

      {/* ---------------- Stats overlapping the hero ---------------- */}
      <div className="relative z-10 mx-auto -mt-12 max-w-screen-2xl px-4 pb-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <StatTile
            label="Reservation requests"
            value={state.total}
            icon={<Book sx={{ fontSize: 22 }} />}
            tint="bg-gradient-to-br from-indigo-500 to-purple-600"
          />
          <StatTile
            label="Reserved copies"
            value={state.active}
            max={maxReservationsAllowed}
            icon={<AccessAlarm sx={{ fontSize: 22 }} />}
            tint="bg-gradient-to-br from-amber-400 to-orange-500"
          />
          <StatTile
            label="Ready for pickup"
            value={state.available}
            icon={<CalendarToday sx={{ fontSize: 22 }} />}
            tint="bg-gradient-to-br from-emerald-400 to-teal-600"
          />
        </div>
      </div>

      {/* ---------------- Sticky tab bar ---------------- */}
      <div className="z-20 border-y border-slate-200/70 bg-white/85 backdrop-blur-xl md:sticky md:top-[78px]">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="Reservation tabs"
            className="flex w-full gap-1 overflow-x-auto rounded-full bg-slate-100 p-1 [scrollbar-width:none] sm:inline-flex sm:w-auto [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((tab, index) => {
              const selected = activeTab === index;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(index)}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-bold transition ${
                    selected
                      ? "bg-white text-indigo-700 shadow-md shadow-indigo-100 ring-1 ring-indigo-100"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p
            className="text-sm font-semibold text-slate-600"
            aria-live="polite"
          >
            {loading
              ? "Loading reservations..."
              : `Showing ${filteredReservations.length} of ${totalReservations} reservations`}
          </p>
        </div>
      </div>

      {/* ---------------- Results ---------------- */}
      <div className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {error}
          </Alert>
        )}
        {actionError && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {actionError}
          </Alert>
        )}
        {limitsError && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 3 }}>
            {limitsError}
          </Alert>
        )}

        {loading ? (
          <div
            className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
            role="status"
            aria-label="Loading reservations"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredReservations.length === 0 ? (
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
                <Book sx={{ fontSize: 32 }} />
              </span>
              <h2
                style={SERIF}
                className="mt-5 text-2xl font-bold text-slate-900"
              >
                {tabs[activeTab].empty || "No reservations found"}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Reserve a book from the catalog and it will show up here.
              </p>
              <button
                type="button"
                onClick={() => navigate("/books")}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-purple-200"
              >
                Browse books
                <ArrowForward sx={{ fontSize: 16 }} />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredReservations.map((reservation) => (
              <MyReservationCard
                key={reservation.id}
                reservation={reservation}
                onCancel={cancelReservation}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && !loading && (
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
      </div>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={3500}
        onClose={() => setNotice("")}
        message={notice}
      />
    </div>
  );
};

export default MyReservation;
