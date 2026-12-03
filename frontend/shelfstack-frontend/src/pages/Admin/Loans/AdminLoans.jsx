import React from "react";
import {
  AccessTime,
  AssignmentReturn,
  CalendarMonth,
  History,
  MenuBook,
  Refresh,
  Search,
  Autorenew,
  CheckCircle,
  DeleteForever,
  WarningAmber,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
  { label: "All Loans", statuses: null, icon: <MenuBook /> },
  {
    label: "Active Loans",
    statuses: ["CHECKED_OUT", "OVERDUE"],
    icon: <AccessTime />,
  },
  {
    label: "History",
    statuses: ["RETURNED", "LOST", "DAMAGED"],
    icon: <History />,
  },
];

const statusColor = {
  CHECKED_OUT: "primary",
  OVERDUE: "error",
  RETURNED: "success",
  LOST: "error",
  DAMAGED: "warning",
};

const formatDate = (date) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString() : "—";

const formatDateTime = (date) => (date ? new Date(date).toLocaleString() : "—");

const AdminLoans = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [page, setPage] = React.useState(0);
  const [loans, setLoans] = React.useState([]);
  const [readyReservations, setReadyReservations] = React.useState([]);
  const [totalLoans, setTotalLoans] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [returningLoanId, setReturningLoanId] = React.useState(null);
  const [conditionLoan, setConditionLoan] = React.useState(null);
  const [fineAmount, setFineAmount] = React.useState("");
  const [savingCondition, setSavingCondition] = React.useState(false);
  const [pickingUpId, setPickingUpId] = React.useState(null);
  const [renewingLoanId, setRenewingLoanId] = React.useState(null);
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

    const loadLoans = async () => {
      await apiRequest("/api/book-loans/admin/update-overdue", {
        method: "POST",
      });
      const [loanPage, readyPage] = await Promise.all([
        apiRequest("/api/book-loans/search", {
          method: "POST",
          body: {
            statuses: filter.statuses,
            searchTerm: debouncedSearch,
            page,
            size: PAGE_SIZE,
            sortBy: "createdAt",
            sortDirection: "DESC",
          },
        }),
        apiRequest("/api/reservations/admin/search", {
          method: "POST",
          body: {
            statuses: ["AVAILABLE"],
            page: 0,
            size: 100,
            sortBy: "availableAt",
            sortDirection: "ASC",
          },
        }),
      ]);
      return { loanPage, readyReservations: readyPage?.content };
    };

    loadLoans()
      .then(({ loanPage, readyReservations: ready }) => {
        if (!Array.isArray(loanPage?.content) || !Array.isArray(ready)) {
          throw new Error("The server returned invalid circulation records.");
        }
        if (active) {
          setLoans(loanPage.content);
          setReadyReservations(ready);
          setTotalLoans(Number(loanPage.totalElements) || 0);
          setTotalPages(Number(loanPage.totalPages) || 0);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setLoans([]);
          setReadyReservations([]);
          setTotalLoans(0);
          setTotalPages(0);
          setError(
            getApiErrorMessage(requestError, "Could not load loan records."),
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

  const handleTabChange = (event, newTab) => {
    setActiveTab(newTab);
    setPage(0);
    setLoading(true);
    setError("");
    setSuccess("");
  };

  const returnBook = async (loan) => {
    const confirmed = window.confirm(
      `Record "${loan.bookTitle}" as returned by ${loan.userName || "this member"}?`,
    );
    if (!confirmed) return;

    setReturningLoanId(loan.id);
    setError("");
    setSuccess("");
    try {
      await apiRequest("/api/book-loans/checkin", {
        method: "POST",
        body: { bookLoanId: loan.id, condition: "RETURNED" },
      });
      setSuccess(`${loan.bookTitle} was marked as returned.`);
      setLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not record this book return."),
      );
    } finally {
      setReturningLoanId(null);
    }
  };

  const openConditionDialog = (loan, condition) => {
    setConditionLoan({ ...loan, condition });
    setFineAmount("");
    setError("");
    setSuccess("");
  };

  const markLoanCondition = async () => {
    const amount = Number(fineAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Enter a positive whole-number fine amount in EGP.");
      return;
    }

    setSavingCondition(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest("/api/book-loans/checkin", {
        method: "POST",
        body: {
          bookLoanId: conditionLoan.id,
          condition: conditionLoan.condition,
          fineAmount: amount,
        },
      });
      const conditionLabel =
        conditionLoan.condition === "LOST" ? "lost" : "damaged";
      setSuccess(
        `${conditionLoan.bookTitle} was marked ${conditionLabel}; the member's outstanding fine was added.`,
      );
      setConditionLoan(null);
      setLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          `Could not mark this book ${conditionLoan.condition.toLowerCase()}.`,
        ),
      );
    } finally {
      setSavingCondition(false);
    }
  };

  const recordPickup = async (reservation) => {
    if (
      !window.confirm(
        `Confirm that ${reservation.userName || "the member"} picked up ${reservation.quantity || 1} ${
          Number(reservation.quantity || 1) === 1 ? "copy" : "copies"
        } of "${reservation.bookTitle}"?`,
      )
    ) {
      return;
    }

    setPickingUpId(reservation.id);
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/api/reservations/${reservation.id}/pickup`, {
        method: "POST",
      });
      setSuccess(
        `${reservation.bookTitle} was picked up by ${reservation.userName || "the member"}; the loan has started.`,
      );
      setLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Could not record this reservation pickup.",
        ),
      );
    } finally {
      setPickingUpId(null);
    }
  };

  const renewLoan = async (loan) => {
    if (!window.confirm(`Extend "${loan.bookTitle}" by 14 days?`)) return;

    setRenewingLoanId(loan.id);
    setError("");
    setSuccess("");
    try {
      await apiRequest("/api/book-loans/renew", {
        method: "POST",
        body: { bookLoanId: loan.id, extensionDays: 14 },
      });
      setSuccess(`${loan.bookTitle} was renewed for 14 days.`);
      setLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not renew this loan."));
    } finally {
      setRenewingLoanId(null);
    }
  };

  const selectedFilter = filters[activeTab];

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <section className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-xl sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-purple-400/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-200">
                Circulation management
              </p>
              <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                Loan desk
              </h1>
              <p className="mt-3 max-w-2xl leading-7 text-indigo-100">
                Confirm pickups to start loans, manage renewals, track overdue
                books, and record returns.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                {selectedFilter.label}
              </p>
              <p className="mt-1 text-3xl font-extrabold">{totalLoans}</p>
              <p className="text-sm text-indigo-100">matching records</p>
            </div>
          </div>
        </section>

        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
            {success}
          </Alert>
        )}

        {readyReservations.length > 0 && (
          <section className="mb-5 overflow-hidden rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                  Collection queue
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-gray-900">
                  Ready for pickup
                </h2>
              </div>
              <Chip
                label={`${readyReservations.length} ${
                  readyReservations.length === 1
                    ? "reservation"
                    : "reservations"
                }`}
                color="success"
                variant="outlined"
              />
            </div>
            <div className="divide-y divide-emerald-100">
              {readyReservations.map((reservation) => (
                <div
                  key={reservation.id}
                  className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                >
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
                    className="h-20 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg shadow-sm"
                  >
                    <img
                      src={
                        reservation.bookCoverImage ||
                        getBookCover(reservation.bookId)
                      }
                      alt={`Cover of ${reservation.bookTitle}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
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
                      className="truncate text-left font-extrabold text-gray-900 hover:text-emerald-700"
                    >
                      {reservation.bookTitle}
                    </button>
                    <p className="mt-1 text-sm text-gray-600">
                      {reservation.quantity || 1}{" "}
                      {Number(reservation.quantity || 1) === 1
                        ? "copy"
                        : "copies"}{" "}
                      for {reservation.userName || "Unknown member"}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-emerald-800">
                      <CalendarMonth sx={{ fontSize: 15 }} />
                      Collect by {formatDateTime(reservation.availableUntil)}
                    </p>
                  </div>
                  <Button
                    variant="contained"
                    startIcon={<CheckCircle />}
                    onClick={() => recordPickup(reservation)}
                    disabled={pickingUpId !== null}
                    sx={{
                      flexShrink: 0,
                      borderRadius: 2.5,
                      px: 2,
                      py: 1.1,
                      textTransform: "none",
                      fontWeight: 800,
                      background:
                        "linear-gradient(135deg, #047857 0%, #0f766e 100%)",
                    }}
                  >
                    {pickingUpId === reservation.id
                      ? "Starting loan..."
                      : "Picked up by user"}
                  </Button>
                </div>
              ))}
            </div>
          </section>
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
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              aria-label="Filter loan records"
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
                  ? "Renew eligible loans or record returns. A loan begins when pickup is confirmed above."
                  : activeTab === 2
                    ? "Previously returned, lost, and damaged loans."
                    : "Complete circulation record for all members."}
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
            <span>Loading loan records...</span>
          </div>
        ) : loans.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white px-6 py-14 text-center shadow-sm">
            <MenuBook sx={{ fontSize: 44, color: "text.secondary" }} />
            <h2 className="mt-3 text-xl font-bold text-gray-900">
              No matching loans
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Try a different filter or search term.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {loans.map((loan) => {
              const isActive =
                loan.status === "CHECKED_OUT" || loan.status === "OVERDUE";
              const overdueDays = Number(loan.overdueDays || 0);
              return (
                <Card
                  key={loan.id}
                  sx={{
                    overflow: "hidden",
                    borderRadius: 3,
                    border: "1px solid #e8eaf3",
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
                          onError={(event) => {
                            event.currentTarget.src = getBookCover(loan.bookId);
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
                          <Chip
                            size="small"
                            label={
                              loan.status?.replaceAll("_", " ") || "Unknown"
                            }
                            color={statusColor[loan.status] || "default"}
                          />
                        </div>
                        <p className="mt-1 truncate text-sm text-gray-600">
                          by {loan.bookAuthor || "Unknown author"}
                        </p>
                        <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-indigo-700">
                          <CalendarMonth sx={{ fontSize: 17 }} />
                          {isActive
                            ? `Due ${formatDate(loan.dueDate)}`
                            : `Returned ${formatDate(loan.returnDate)}`}
                          {loan.status === "OVERDUE" && (
                            <span className="ml-1 text-red-600">
                              · {overdueDays} days overdue
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-slate-50 px-4 py-3 lg:min-w-56">
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Member
                      </p>
                      <p className="mt-1 truncate font-bold text-gray-800">
                        {loan.userName || "Unknown member"}
                      </p>
                      <p className="truncate text-sm text-gray-500">
                        {loan.userEmail || "—"}
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
                        <AccessTime sx={{ fontSize: 15 }} />
                        Checked out {formatDate(loan.checkoutDate)}
                      </p>
                    </div>

                    {activeTab === 1 && isActive && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {loan.status === "CHECKED_OUT" &&
                          Number(loan.renewalCount) <
                            Number(loan.maxRenewals) && (
                            <Button
                              variant="outlined"
                              startIcon={<Autorenew />}
                              onClick={() => renewLoan(loan)}
                              disabled={renewingLoanId !== null}
                              sx={{
                                borderRadius: 2.5,
                                px: 2,
                                py: 1.1,
                                textTransform: "none",
                                fontWeight: 800,
                              }}
                            >
                              {renewingLoanId === loan.id
                                ? "Renewing..."
                                : "Renew 14 days"}
                            </Button>
                          )}
                        <Button
                          variant="contained"
                          startIcon={<AssignmentReturn />}
                          onClick={() => returnBook(loan)}
                          disabled={returningLoanId !== null}
                          sx={{
                            borderRadius: 2.5,
                            px: 2.2,
                            py: 1.15,
                            textTransform: "none",
                            fontWeight: 800,
                            background:
                              "linear-gradient(135deg, #356348 0%, #b76c3e 100%)",
                            boxShadow: "0 5px 14px rgba(53,99,72,.2)",
                          }}
                        >
                          {returningLoanId === loan.id
                            ? "Recording return..."
                            : "Return book"}
                        </Button>
                        <Button
                          variant="outlined"
                          color="warning"
                          startIcon={<WarningAmber />}
                          onClick={() => openConditionDialog(loan, "DAMAGED")}
                          disabled={savingCondition || conditionLoan !== null}
                          sx={{
                            borderRadius: 2.5,
                            px: 1.8,
                            py: 1.1,
                            textTransform: "none",
                            fontWeight: 800,
                          }}
                        >
                          Mark damaged
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<DeleteForever />}
                          onClick={() => openConditionDialog(loan, "LOST")}
                          disabled={savingCondition || conditionLoan !== null}
                          sx={{
                            borderRadius: 2.5,
                            px: 1.8,
                            py: 1.1,
                            textTransform: "none",
                            fontWeight: 800,
                          }}
                        >
                          Mark lost
                        </Button>
                      </div>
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
      <Dialog
        open={Boolean(conditionLoan)}
        onClose={() => !savingCondition && setConditionLoan(null)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="loan-condition-title"
      >
        <DialogTitle id="loan-condition-title">
          Mark book as {conditionLoan?.condition?.toLowerCase()}?
        </DialogTitle>
        <DialogContent>
          <div className="mb-4 rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            This closes the active loan, removes the copy from circulation, and
            creates an outstanding fine for the member.
          </div>
          <p className="mb-3 text-sm text-gray-600">
            Set the fine amount for <strong>{conditionLoan?.bookTitle}</strong>.
          </p>
          <TextField
            autoFocus
            required
            fullWidth
            label="Fine amount (EGP)"
            type="number"
            value={fineAmount}
            onChange={(event) => setFineAmount(event.target.value)}
            disabled={savingCondition}
            slotProps={{
              htmlInput: { min: 1, step: 1 },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setConditionLoan(null)}
            disabled={savingCondition}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color={conditionLoan?.condition === "LOST" ? "error" : "warning"}
            startIcon={
              conditionLoan?.condition === "LOST" ? (
                <DeleteForever />
              ) : (
                <WarningAmber />
              )
            }
            onClick={markLoanCondition}
            disabled={savingCondition || !fineAmount}
          >
            {savingCondition
              ? "Saving..."
              : `Confirm ${conditionLoan?.condition?.toLowerCase()}`}
          </Button>
        </DialogActions>
      </Dialog>
    </main>
  );
};

export default AdminLoans;
