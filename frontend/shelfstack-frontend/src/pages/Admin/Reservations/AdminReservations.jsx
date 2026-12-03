import React from "react";
import {
  AccessTime,
  CalendarMonth,
  CheckCircle,
  History,
  MenuBook,
  Refresh,
  Search,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  InputAdornment,
  Tab,
  Tabs,
  TextField,
} from "@mui/material";
import { useNavigate } from "react-router";
import { apiRequest, getApiErrorMessage } from "../../../api/client";
import { getBookCover } from "../../../assets/books/bookCovers";
import { navigateToBookDetails } from "../../BookDetails/navigateToBookDetails";

const PAGE_SIZE = 12;

const filters = [
  { label: "All Reservations", statuses: null, icon: <MenuBook /> },
  {
    label: "Active",
    statuses: ["PENDING", "AVAILABLE"],
    icon: <AccessTime />,
  },
  {
    label: "History",
    statuses: ["FULFILLED", "CANCELLED", "EXPIRED"],
    icon: <History />,
  },
];

const reservationStatusColor = {
  PENDING: "warning",
  AVAILABLE: "success",
  FULFILLED: "primary",
  CANCELLED: "default",
  EXPIRED: "error",
};

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString() : "—";

const AdminReservations = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [page, setPage] = React.useState(0);
  const [reservations, setReservations] = React.useState([]);
  const [totalReservations, setTotalReservations] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [approvingId, setApprovingId] = React.useState(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [error, setError] = React.useState("");
  const [success, setSuccess] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    let active = true;
    const filter = filters[activeTab];

    apiRequest("/api/reservations/admin/search", {
      method: "POST",
      body: {
        statuses: filter.statuses,
        searchTerm: debouncedSearch,
        page,
        size: PAGE_SIZE,
        sortBy: "reservedAt",
        sortDirection: "DESC",
      },
    })
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid reservation list.");
        }
        if (active) {
          setReservations(result.content);
          setTotalReservations(Number(result.totalElements) || 0);
          setTotalPages(Number(result.totalPages) || 0);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setReservations([]);
          setTotalReservations(0);
          setTotalPages(0);
          setError(
            getApiErrorMessage(
              requestError,
              "Could not load reservation records.",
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
  }, [activeTab, debouncedSearch, page, refreshKey]);

  const handleApprove = async (reservation) => {
    if (
      !window.confirm(
        `Approve ${reservation.quantity || 1} ${
          Number(reservation.quantity || 1) === 1 ? "copy" : "copies"
        } of ${reservation.bookTitle} for ${reservation.userName} and hold them for pickup for 3 days?`,
      )
    ) {
      return;
    }

    setApprovingId(reservation.id);
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/reservations/${reservation.id}/fulfill`, {
        method: "POST",
      });
      setSuccess(
        `${reservation.quantity || 1} ${
          Number(reservation.quantity || 1) === 1 ? "copy" : "copies"
        } of ${reservation.bookTitle} are ready for ${reservation.userName} to pick up. The hold expires in 3 days.`,
      );
      setLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Could not approve this reservation.",
        ),
      );
    } finally {
      setApprovingId(null);
    }
  };

  const selectedFilter = filters[activeTab];

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <section className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-xl sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-purple-400/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-200">
                Member requests
              </p>
              <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                Reservations desk
              </h1>
              <p className="mt-3 max-w-2xl leading-7 text-indigo-100">
                Review requests and set aside available copies for members.
                Their loan starts only when pickup is recorded.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                {selectedFilter.label}
              </p>
              <p className="mt-1 text-3xl font-extrabold">
                {totalReservations}
              </p>
              <p className="text-sm text-indigo-100">matching requests</p>
            </div>
          </div>
        </section>

        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert
            severity="success"
            sx={{ mb: 2, borderRadius: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => navigate("/admin/loans")}
              >
                View loans
              </Button>
            }
          >
            {success}
          </Alert>
        )}

        <Card
          sx={{
            mb: 3,
            overflow: "hidden",
            borderRadius: 3,
            boxShadow: "0 8px 24px rgba(15,23,42,.07)",
          }}
        >
          <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Tabs
              value={activeTab}
              onChange={(event, newTab) => {
                setActiveTab(newTab);
                setPage(0);
                setLoading(true);
                setError("");
                setSuccess("");
              }}
              variant="scrollable"
              scrollButtons="auto"
              aria-label="Filter reservations"
              sx={{
                px: { xs: 1, sm: 2 },
                "& .MuiTab-root": {
                  minHeight: 64,
                  textTransform: "none",
                  fontSize: "0.95rem",
                  fontWeight: 700,
                },
                "& .Mui-selected": { color: "primary.main" },
              }}
            >
              {filters.map((filter) => (
                <Tab
                  key={filter.label}
                  icon={filter.icon}
                  iconPosition="start"
                  label={filter.label}
                />
              ))}
            </Tabs>
          </Box>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-gray-900">
                {selectedFilter.label}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {activeTab === 1
                  ? "Mark a pending request ready when copies are available. The member has 3 days to collect them."
                  : activeTab === 2
                    ? "Completed, cancelled, and expired reservation requests."
                    : "Every reservation request across the library."}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <TextField
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                  setLoading(true);
                  setError("");
                }}
                placeholder="Search books or members"
                size="small"
                sx={{
                  width: { xs: "100%", sm: 300 },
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
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={() => {
                  setLoading(true);
                  setRefreshKey((key) => key + 1);
                }}
                disabled={loading}
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
              >
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-600">
            <CircularProgress size={26} />
            <span>Loading reservation requests...</span>
          </div>
        ) : reservations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-emerald-200 bg-white px-6 py-14 text-center shadow-sm">
            <MenuBook sx={{ fontSize: 44, color: "text.secondary" }} />
            <h2 className="mt-3 text-xl font-bold text-gray-900">
              No matching reservations
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Try a different filter or search term.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reservations.map((reservation) => {
              const activeReservation = ["PENDING", "AVAILABLE"].includes(
                reservation.status,
              );
              const requestedCopies = Math.max(
                1,
                Number(reservation.quantity) || 1,
              );
              const availableCopies = Math.max(
                0,
                Number(reservation.availableCopies) || 0,
              );
              const canApprove =
                reservation.status === "PENDING" &&
                availableCopies >= requestedCopies;
              const availabilityMessage =
                reservation.status === "AVAILABLE"
                  ? `Ready for pickup until ${formatDate(reservation.availableUntil)}`
                  : reservation.status === "FULFILLED"
                  ? "Picked up · loan started"
                  : reservation.status === "CANCELLED"
                    ? "Reservation cancelled"
                    : reservation.status === "EXPIRED"
                      ? "Reservation expired"
                      : !activeReservation
                        ? "No longer active"
                        : canApprove
                          ? `${availableCopies} copies available`
                          : `Waiting for ${Math.max(
                              1,
                              requestedCopies - availableCopies,
                            )} more ${
                              requestedCopies - availableCopies === 1
                                ? "copy"
                                : "copies"
                            }`;
              return (
                <Card
                  key={reservation.id}
                  sx={{
                    overflow: "hidden",
                    borderRadius: 3,
                    border: "1px solid #e8eee8",
                    boxShadow: "0 5px 18px rgba(15,23,42,.05)",
                    transition: "box-shadow .2s ease, transform .2s ease",
                    "&:hover": {
                      transform: "translateY(-2px)",
                      boxShadow: "0 12px 26px rgba(15,23,42,.1)",
                    },
                  }}
                >
                  <CardContent className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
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
                        className="h-24 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-emerald-50 shadow-sm"
                      >
                        <img
                          src={
                            reservation.bookCoverImage ||
                            getBookCover(reservation.bookId)
                          }
                          alt={`Cover of ${reservation.bookTitle}`}
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = getBookCover(
                              reservation.bookId,
                            );
                          }}
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <div className="min-w-0">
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
                            className="truncate text-left text-lg font-extrabold text-gray-900 hover:text-emerald-700"
                          >
                            {reservation.bookTitle}
                          </button>
                          <Chip
                            size="small"
                            label={
                              reservation.status === "AVAILABLE"
                                ? "READY FOR PICKUP"
                                : reservation.status?.replaceAll("_", " ") ||
                                  "Unknown"
                            }
                            color={
                              reservationStatusColor[reservation.status] ||
                              "default"
                            }
                          />
                          <Chip
                            size="small"
                            label={`${reservation.quantity || 1} ${
                              Number(reservation.quantity || 1) === 1
                                ? "copy"
                                : "copies"
                            }`}
                            variant="outlined"
                          />
                        </div>
                        <p className="mt-1 truncate text-sm text-gray-600">
                          by {reservation.bookAuthor || "Unknown author"}
                        </p>
                        <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-500">
                          <CalendarMonth sx={{ fontSize: 17 }} />
                          Requested {formatDate(reservation.reservedAt)}
                          {reservation.queuePosition != null &&
                            ` · Queue #${reservation.queuePosition}`}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-slate-50 px-4 py-3 lg:min-w-56">
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Member
                      </p>
                      <p className="mt-1 truncate font-bold text-gray-800">
                        {reservation.userName || "Unknown member"}
                      </p>
                      <p className="truncate text-sm text-gray-500">
                        {reservation.userEmail || "—"}
                      </p>
                      <p
                        className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${
                          canApprove
                            ? "text-emerald-700"
                            : activeReservation
                              ? "text-amber-700"
                              : "text-slate-500"
                        }`}
                      >
                        {canApprove ? (
                          <CheckCircle sx={{ fontSize: 15 }} />
                        ) : (
                          <AccessTime sx={{ fontSize: 15 }} />
                        )}
                        {availabilityMessage}
                      </p>
                    </div>

                    {activeTab === 1 && reservation.status === "PENDING" && (
                      <Button
                        variant="contained"
                        startIcon={<CheckCircle />}
                        onClick={() => handleApprove(reservation)}
                        disabled={!canApprove || approvingId !== null}
                        sx={{
                          flexShrink: 0,
                          borderRadius: 2.5,
                          px: 2.2,
                          py: 1.15,
                          textTransform: "none",
                          fontWeight: 800,
                          background:
                            "linear-gradient(135deg, #047857 0%, #0f766e 100%)",
                          boxShadow: "0 5px 14px rgba(4,120,87,.2)",
                        }}
                      >
                        {approvingId === reservation.id
                          ? "Setting aside copies..."
                          : canApprove
                            ? "Mark ready for pickup"
                            : "Waiting for enough copies"}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {totalPages > 1 && !loading && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <Button
              variant="outlined"
              disabled={page === 0}
              onClick={() => {
                setLoading(true);
                setPage((current) => current - 1);
              }}
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Previous
            </Button>
            <span className="text-sm font-semibold text-gray-600">
              Page {page + 1} of {totalPages}
            </span>
            <Button
              variant="outlined"
              disabled={page + 1 >= totalPages}
              onClick={() => {
                setLoading(true);
                setPage((current) => current + 1);
              }}
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </main>
  );
};

export default AdminReservations;
