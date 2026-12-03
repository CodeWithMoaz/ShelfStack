import React from "react";
import {
  AutoStories,
  ChevronRight,
  EventAvailable,
  LibraryBooks,
  PeopleAlt,
  Refresh,
  Schedule,
  TrendingUp,
} from "@mui/icons-material";
import {
  Alert,
  Button,
  Card,
  Chip,
  CircularProgress,
  IconButton,
  LinearProgress,
  Tooltip,
} from "@mui/material";
import { Link, useNavigate } from "react-router";
import { DEMO_MODE, apiRequest, getApiErrorMessage } from "../../../api/client";
import { getBookCover } from "../../../assets/books/bookCovers";
import { navigateToBookDetails } from "../../BookDetails/navigateToBookDetails";

const formatTimestamp = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

const createSearch = (statuses, size, sortBy) =>
  apiRequest("/api/book-loans/search", {
    method: "POST",
    body: {
      statuses,
      page: 0,
      size,
      sortBy,
      sortDirection: "DESC",
    },
  });

const createReservationSearch = (statuses, size) =>
  apiRequest("/api/reservations/admin/search", {
    method: "POST",
    body: {
      statuses,
      page: 0,
      size,
      sortBy: "reservedAt",
      sortDirection: "DESC",
    },
  });

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      await apiRequest("/api/book-loans/admin/update-overdue", {
        method: "POST",
      });

      const [
        bookStats,
        users,
        activeLoans,
        overdueLoans,
        recentLoans,
        activeReservations,
        readyReservations,
        recentReservations,
        recentBooks,
      ] = await Promise.all([
        apiRequest("/api/books/stats"),
        apiRequest("/api/users/list"),
        createSearch(["CHECKED_OUT", "OVERDUE"], 1, "createdAt"),
        createSearch(["OVERDUE"], 1, "dueDate"),
        createSearch(null, 5, "createdAt"),
        createReservationSearch(["PENDING", "AVAILABLE"], 1),
        createReservationSearch(["AVAILABLE"], 1),
        createReservationSearch(null, 5),
        apiRequest(
          "/api/admin/books?page=0&size=4&sortBy=createdAt&sortDirection=DESC",
        ),
      ]);

      if (
        !Array.isArray(users) ||
        !Array.isArray(recentLoans?.content) ||
        !Array.isArray(recentReservations?.content) ||
        !Array.isArray(recentBooks?.content)
      ) {
        throw new Error("The server returned incomplete dashboard data.");
      }

      const recentActivity = [
        ...recentLoans.content.map((loan) => ({
          id: `loan-${loan.id}`,
          person: loan.userName || loan.userEmail || "Library member",
          title: loan.bookTitle || "Untitled book",
          category: "Loan",
          status: loan.status || "UNKNOWN",
          date: loan.updatedAt || loan.createdAt || loan.checkoutDate,
        })),
        ...recentReservations.content.map((reservation) => ({
          id: `reservation-${reservation.id}`,
          person:
            reservation.userName ||
            reservation.userEmail ||
            "Library member",
          title: reservation.bookTitle || "Untitled book",
          category: "Reservation",
          status: reservation.status || "UNKNOWN",
          date:
            reservation.fulfilledAt ||
            reservation.updatedAt ||
            reservation.reservedAt,
        })),
      ]
        .sort(
          (left, right) =>
            new Date(right.date || 0).getTime() -
            new Date(left.date || 0).getTime(),
        )
        .slice(0, 6);

      if (active) {
        setDashboard({
          totalBooks: Number(bookStats?.totalActiveBooks) || 0,
          availableBooks: Number(bookStats?.totalAvailableBooks) || 0,
          users: users.length,
          activeLoans: Number(activeLoans?.totalElements) || 0,
          overdueLoans: Number(overdueLoans?.totalElements) || 0,
          activeReservations: Number(activeReservations?.totalElements) || 0,
          readyReservations: Number(readyReservations?.totalElements) || 0,
          recentActivity,
          newArrivals: recentBooks.content,
        });
        setError("");
      }
    };

    loadDashboard()
      .catch((requestError) => {
        if (active) {
          setDashboard(null);
          setError(
            getApiErrorMessage(
              requestError,
              "Could not load live dashboard data.",
            ),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const refresh = () => {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  };

  const totalBooks = dashboard?.totalBooks || 0;
  const availableBooks = dashboard?.availableBooks || 0;
  const availabilityPercent = totalBooks
    ? Math.min((availableBooks / totalBooks) * 100, 100)
    : 0;
  const metrics = [
    {
      label: "Active titles",
      value: dashboard?.totalBooks,
      detail: "Books listed in the catalog",
      icon: <LibraryBooks sx={{ color: "white", fontSize: 28 }} />,
      color: "from-indigo-500 to-indigo-700",
    },
    {
      label: "Active loans",
      value: dashboard?.activeLoans,
      detail: `${dashboard?.overdueLoans || 0} overdue`,
      icon: <AutoStories sx={{ color: "white", fontSize: 28 }} />,
      color: "from-purple-500 to-purple-700",
    },
    {
      label: "Registered accounts",
      value: dashboard?.users,
      detail: "Members and administrators",
      icon: <PeopleAlt sx={{ color: "white", fontSize: 28 }} />,
      color: "from-emerald-500 to-emerald-700",
    },
    {
      label: "Active reservations",
      value: dashboard?.activeReservations,
      detail: `${dashboard?.readyReservations || 0} ready for pickup`,
      icon: <EventAvailable sx={{ color: "white", fontSize: 28 }} />,
      color: "from-amber-500 to-orange-600",
    },
  ];

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-xl sm:p-8 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm font-semibold text-indigo-100">
              <TrendingUp fontSize="small" />
              Live library overview
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your library, at a glance
            </h1>
            <p className="mt-2 max-w-2xl leading-6 text-indigo-100">
              A current view of your catalog, circulation, reservations, and
              reader community.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              component={Link}
              to="/admin/reservations"
              variant="outlined"
              sx={{
                borderColor: "rgba(255,255,255,.45)",
                color: "white",
                borderRadius: 2,
                textTransform: "none",
                "&:hover": {
                  borderColor: "white",
                  bgcolor: "rgba(255,255,255,.08)",
                },
              }}
            >
              Review reservations
            </Button>
            <Button
              component={Link}
              to="/admin/books"
              variant="contained"
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 800,
              }}
            >
              Manage catalog
            </Button>
          </div>
        </header>

        <div className="mb-4 flex items-center justify-between">
          <Chip
            icon={<TrendingUp />}
            label={DEMO_MODE ? "Sample library data" : "Connected to live records"}
            color="success"
            variant="outlined"
            sx={{ bgcolor: "background.paper" }}
          />
          <Tooltip title="Refresh dashboard">
            <span>
              <IconButton
                onClick={refresh}
                disabled={loading}
                aria-label="Refresh dashboard"
                sx={{ bgcolor: "background.paper", boxShadow: 1 }}
              >
                <Refresh />
              </IconButton>
            </span>
          </Tooltip>
        </div>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3, borderRadius: 2 }}
            action={
              <Button color="inherit" size="small" onClick={refresh}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {loading && !dashboard ? (
          <div className="flex min-h-72 items-center justify-center gap-3 text-gray-600">
            <CircularProgress size={28} />
            <span>Loading live library data...</span>
          </div>
        ) : dashboard ? (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {metrics.map((metric) => (
                <Card
                  key={metric.label}
                  className="rounded-2xl border border-gray-100 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-gray-500">
                        {metric.label}
                      </p>
                      <p className="mt-3 text-3xl font-extrabold text-gray-900">
                        {metric.value}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {metric.detail}
                      </p>
                    </div>
                    <div
                      className={`rounded-2xl bg-gradient-to-br ${metric.color} p-3 shadow-md`}
                    >
                      {metric.icon}
                    </div>
                  </div>
                </Card>
              ))}
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr_0.75fr]">
              <Card className="overflow-hidden rounded-3xl border border-gray-100 p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
                      Fresh on the shelves
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold text-gray-900">
                      New arrivals
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Recently added titles from your catalog
                    </p>
                  </div>
                  <Button
                    component={Link}
                    to="/admin/books"
                    endIcon={<ChevronRight />}
                    sx={{ textTransform: "none", fontWeight: 700 }}
                  >
                    View catalog
                  </Button>
                </div>

                {dashboard.newArrivals.length ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {dashboard.newArrivals.map((book) => (
                      <article
                        key={book.id}
                        className="flex min-w-0 gap-4 rounded-2xl border border-gray-100 bg-slate-50/70 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/50"
                      >
                        <button
                          type="button"
                          aria-label={`View ${book.title}`}
                          onClick={() => navigateToBookDetails(navigate, book)}
                          className="h-28 w-[4.5rem] shrink-0 cursor-pointer overflow-hidden rounded-xl bg-indigo-100 shadow-sm"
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
                        <div className="min-w-0 py-1">
                          <Chip
                            size="small"
                            label={book.genreName || "New title"}
                            color="primary"
                            variant="outlined"
                            sx={{ mb: 1, maxWidth: "100%" }}
                          />
                          <button
                            type="button"
                            onClick={() => navigateToBookDetails(navigate, book)}
                            className="line-clamp-2 text-left font-bold leading-snug text-gray-900 hover:text-indigo-600"
                          >
                            {book.title}
                          </button>
                          <p className="mt-1 truncate text-sm text-gray-500">
                            {book.author}
                          </p>
                          <p className="mt-2 text-xs font-semibold text-emerald-700">
                            {Number(book.availableCopies) > 0
                              ? `${book.availableCopies} available`
                              : "Currently unavailable"}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-gray-200 px-5 py-10 text-center text-sm text-gray-500">
                    There are no catalog titles to feature yet.
                  </div>
                )}
              </Card>

              <Card className="rounded-3xl border border-gray-100 p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                      Collection health
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold text-gray-900">
                      Inventory availability
                    </h2>
                  </div>
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <LibraryBooks />
                  </span>
                </div>
                <div className="flex items-end justify-between">
                  <p className="text-4xl font-extrabold text-gray-900">
                    {availableBooks}
                    <span className="ml-1 text-lg font-semibold text-gray-400">
                      / {totalBooks}
                    </span>
                  </p>
                  <p className="pb-1 text-sm font-bold text-emerald-700">
                    {Math.round(availabilityPercent)}% available
                  </p>
                </div>
                <LinearProgress
                  variant="determinate"
                  value={availabilityPercent}
                  color="success"
                  sx={{ mt: 2, height: 9, borderRadius: 8 }}
                />
                <p className="mt-3 text-sm leading-6 text-gray-500">
                  Active catalog titles with at least one copy ready to borrow.
                </p>

                <div className="mt-6 rounded-2xl bg-indigo-50/70 p-4">
                  <div className="flex items-start gap-3">
                    <span className="rounded-xl bg-white p-2 text-indigo-700 shadow-sm">
                      <Schedule fontSize="small" />
                    </span>
                    <div>
                      <p className="font-bold text-gray-900">
                        Keep circulation moving
                      </p>
                      <p className="mt-1 text-sm leading-5 text-gray-600">
                        {dashboard.overdueLoans
                          ? `${dashboard.overdueLoans} overdue ${
                              dashboard.overdueLoans === 1
                                ? "loan needs"
                                : "loans need"
                            } staff follow-up.`
                          : "No overdue loans are currently recorded."}
                      </p>
                    </div>
                  </div>
                  <Button
                    component={Link}
                    to="/admin/loans"
                    endIcon={<ChevronRight />}
                    sx={{ mt: 1, ml: 7, textTransform: "none" }}
                  >
                    Open loans
                  </Button>
                </div>
              </Card>
            </section>

            <section className="mt-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900">
                    Latest circulation records
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {DEMO_MODE
                      ? "Recent sample loan and reservation activity"
                      : "Recent loan and reservation updates from the server"}
                  </p>
                </div>
                <AutoStories sx={{ color: "primary.main", fontSize: 28 }} />
              </div>
              {dashboard.recentActivity.length ? (
                <div className="divide-y divide-gray-100">
                  {dashboard.recentActivity.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="rounded-xl bg-indigo-50 p-2 text-indigo-700">
                          {activity.category === "Loan" ? (
                            <AutoStories fontSize="small" />
                          ) : (
                            <EventAvailable fontSize="small" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-gray-900">
                            {activity.person}
                          </p>
                          <p className="truncate text-sm text-gray-500">
                            {activity.category} · {activity.title}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 pl-12 sm:pl-0">
                        <Chip
                          size="small"
                          label={activity.status.replaceAll("_", " ")}
                          variant="outlined"
                        />
                        <time className="whitespace-nowrap text-xs text-gray-400">
                          {formatTimestamp(activity.date)}
                        </time>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-200 px-5 py-10 text-center text-sm text-gray-500">
                  No loan or reservation records are available yet.
                </div>
              )}
            </section>
          </>
        ) : (
          !loading && (
            <div className="flex min-h-56 items-center justify-center text-gray-500">
              Dashboard data is unavailable.
            </div>
          )
        )}
      </div>
    </main>
  );
};

export default AdminDashboard;
