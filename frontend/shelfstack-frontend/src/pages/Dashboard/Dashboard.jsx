import React from "react";
import { Alert, Button } from "@mui/material";
import {
  ArrowForward,
  AutoAwesome,
  AutoStories,
  CalendarMonth,
  CardMembership,
  EventAvailable,
  History as HistoryIcon,
  LibraryBooks,
  MenuBook,
  Schedule,
} from "@mui/icons-material";
import { useNavigate } from "react-router";
import StatesCard from "./StatesCard";
import StateConfig from "./StateConfig";
import CurrentLoans from "./CurrentLoans";
import Reservation from "./Reservation";
import ReadingHistory from "./ReadingHistory";
import Recommendation from "./Recommendation";
import {
  BookCover,
  Pill,
  SERIF,
  Skeleton,
  clampPercent,
  formatDate,
  parseDate,
} from "./DashboardUi";
import { getBookCover } from "../../assets/books/bookCovers";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import {
  apiRequest,
  getApiErrorMessage,
  readSessionUser,
} from "../../api/client";

const PAGE_SIZE = 100;

const fetchPage = async (path) => {
  const result = await apiRequest(path);
  if (!Array.isArray(result?.content)) {
    throw new Error("The server returned an invalid dashboard list.");
  }
  return {
    content: result.content,
    totalElements: Number(result.totalElements) || 0,
  };
};

/* ------------------------------------------------------------------ */
/* Presentation helpers                                                */
/* ------------------------------------------------------------------ */

const TAB_META = [
  {
    key: "loans",
    label: "Current loans",
    short: "Loans",
    icon: <LibraryBooks fontSize="small" />,
  },
  {
    key: "reservations",
    label: "Reservations",
    short: "Reserved",
    icon: <EventAvailable fontSize="small" />,
  },
  {
    key: "returned",
    label: "Returned",
    short: "Returned",
    icon: <HistoryIcon fontSize="small" />,
  },
  {
    key: "picks",
    label: "Catalog picks",
    short: "Picks",
    icon: <AutoAwesome fontSize="small" />,
  },
];

// Clicking a stat card jumps to the matching tab.
const STAT_TAB = { loans: 0, reservations: 1, read: 2, overdue: 0 };

// Newest book in front and centred; the others fan out behind it.
const FAN_POSITIONS = [
  "left-1/2 top-0 z-30 -translate-x-1/2 hover:-translate-y-3",
  "left-[6%] top-[12%] z-10 -rotate-[11deg] hover:-translate-y-3 hover:-rotate-[6deg]",
  "right-[6%] top-[12%] z-20 rotate-[11deg] hover:-translate-y-3 hover:rotate-[6deg]",
];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const RingGauge = ({ value, max, size = 128, stroke = 11 }) => {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = max > 0 ? Math.min(1, value / max) : 0;
  const full = max > 0 && value >= max;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        max > 0 ? `${value} of ${max} loans in use` : "No loan allowance yet"
      }
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="dash-gauge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={full ? "#f59e0b" : "#6366f1"} />
            <stop offset="100%" stopColor={full ? "#f43f5e" : "#a855f7"} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e0e7ff"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#dash-gauge)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - (ready ? fraction : 0))}
          style={{
            transition: "stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {max > 0 ? (
          <>
            <span
              style={SERIF}
              className="text-3xl font-bold leading-none tabular-nums text-slate-900"
            >
              {value}
              <span className="text-lg text-slate-400">/{max}</span>
            </span>
            <span className="mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              loans
            </span>
          </>
        ) : (
          <CardMembership sx={{ fontSize: 36, color: "#a5b4fc" }} />
        )}
      </div>
    </div>
  );
};

const MiniMeter = ({ label, value, max }) => (
  <div>
    <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-500">
      <span>{label}</span>
      <span className="tabular-nums">
        {value} / {max}
      </span>
    </div>
    <div className="h-2 overflow-hidden rounded-full bg-indigo-100">
      <div
        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-1000"
        style={{ width: `${clampPercent((value / max) * 100)}%` }}
      />
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const Dashboard = () => {
  const navigate = useNavigate();
  const user = readSessionUser();
  const [activeTab, setActiveTab] = React.useState(0);
  const [dashboard, setDashboard] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [refreshKey, setRefreshKey] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const subscriptionRequest = apiRequest(
      "/api/subscriptions/user/active",
    ).catch((requestError) => {
      const message = getApiErrorMessage(requestError, "");
      if (/no active subscription found/i.test(message)) return null;
      throw requestError;
    });

    const loanPagesRequest = (async () => {
      // Each loan-list request refreshes overdue statuses, so keep these reads ordered.
      const checkedOutPage = await fetchPage(
        `/api/book-loans/my?status=CHECKED_OUT&page=0&size=${PAGE_SIZE}`,
      );
      const overduePage = await fetchPage(
        `/api/book-loans/my?status=OVERDUE&page=0&size=${PAGE_SIZE}`,
      );
      const returnedPage = await fetchPage(
        `/api/book-loans/my?status=RETURNED&page=0&size=${PAGE_SIZE}`,
      );
      return { checkedOutPage, overduePage, returnedPage };
    })();

    Promise.all([
      loanPagesRequest,
      fetchPage(
        `/api/reservations/my?activeOnly=true&page=0&size=${PAGE_SIZE}&sortBy=reservedAt&sortDirection=DESC`,
      ),
      subscriptionRequest,
    ])
      .then(
        ([
          { checkedOutPage, overduePage, returnedPage },
          reservationPage,
          subscription,
        ]) => {
          if (!active) return;
          const currentLoans = [
            ...checkedOutPage.content,
            ...overduePage.content,
          ].sort(
            (first, second) =>
              new Date(first.dueDate) - new Date(second.dueDate),
          );
          const returnedLoans = [...returnedPage.content].sort(
            (first, second) =>
              new Date(second.returnDate || second.checkoutDate) -
              new Date(first.returnDate || first.checkoutDate),
          );

          setDashboard({
            currentLoans,
            returnedLoans,
            reservations: reservationPage.content,
            activeLoans:
              checkedOutPage.totalElements + overduePage.totalElements,
            overdueLoans: overduePage.totalElements,
            returnedBooks: returnedPage.totalElements,
            activeReservations: reservationPage.content.reduce(
              (total, reservation) => total + Number(reservation.quantity || 1),
              0,
            ),
            subscription,
          });
        },
      )
      .catch((requestError) => {
        if (active) {
          setDashboard(null);
          setError(
            getApiErrorMessage(
              requestError,
              "Could not load your library dashboard.",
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

  /* ---------------- Derived values ---------------- */

  const planName = dashboard?.subscription?.planName || "No active plan";
  const maxBooksAllowed = Number(dashboard?.subscription?.maxBookAllowed || 0);
  const maxReservationsAllowed = Number(
    dashboard?.subscription?.maxReservationsAllowed || 0,
  );
  const activeLoans = Number(dashboard?.activeLoans || 0);
  const overdueLoans = Number(dashboard?.overdueLoans || 0);
  const firstName = user?.fullName?.trim().split(/\s+/)[0] || "Reader";

  const currentLoans = dashboard?.currentLoans || [];
  const shelfLoans = currentLoans.slice(0, 3);
  const nextLoan = currentLoans[0];
  const nextOverdue = nextLoan?.status === "OVERDUE";
  const nextDays = nextLoan
    ? Number(nextOverdue ? nextLoan.overdueDays : nextLoan.remainingDays) || 0
    : 0;
  const coverOf = (loan) => loan.bookCoverImage || getBookCover(loan.bookId);
  const heroCover = nextLoan ? coverOf(nextLoan) : null;

  const membershipEnd = parseDate(dashboard?.subscription?.endDate);
  const membershipDaysLeft = membershipEnd
    ? Math.max(0, Math.ceil((membershipEnd.getTime() - Date.now()) / 86400000))
    : null;

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const summary = loading
    ? "Loading your library activity…"
    : !dashboard
      ? "We couldn’t load your library activity right now."
      : overdueLoans > 0
        ? `You have ${overdueLoans} overdue ${
            overdueLoans === 1 ? "book" : "books"
          }. Please return ${overdueLoans === 1 ? "it" : "them"} soon.`
        : activeLoans > 0
          ? `${activeLoans} ${
              activeLoans === 1 ? "book is" : "books are"
            } on your shelf${
              nextLoan
                ? `, and the next one is due ${formatDate(nextLoan.dueDate)}.`
                : "."
            }`
          : "Your shelf is clear. Find something new to read today.";

  const openLoan = (loan) =>
    navigateToBookDetails(navigate, {
      ...loan,
      id: loan.bookId,
      title: loan.bookTitle,
      author: loan.bookAuthor,
      cover: coverOf(loan),
    });

  const tabCounts = dashboard
    ? [
        dashboard.activeLoans,
        dashboard.activeReservations,
        dashboard.returnedBooks,
        null,
      ]
    : [];

  const handleTabKeyDown = (event) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const last = TAB_META.length - 1;
    let next = activeTab;
    if (event.key === "ArrowRight")
      next = activeTab === last ? 0 : activeTab + 1;
    if (event.key === "ArrowLeft")
      next = activeTab === 0 ? last : activeTab - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;
    setActiveTab(next);
    document.getElementById(`dashboard-tab-${next}`)?.focus();
  };

  /* ---------------- Render ---------------- */

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 py-5 sm:py-8">
      <div className="mx-auto max-w-screen-2xl space-y-5 px-4 sm:space-y-6 sm:px-6 lg:px-8">
        {/* ---------------- Hero ---------------- */}
        <section className="dash-rise relative isolate overflow-hidden rounded-[1.75rem] bg-slate-950 text-white shadow-2xl shadow-indigo-950/30 sm:rounded-[2rem]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
          >
            {heroCover && (
              <img
                src={heroCover}
                alt=""
                className="h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150"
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

          <div className="relative grid items-center gap-8 p-6 sm:p-9 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:p-12">
            <div className="text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-100 ring-1 ring-white/20 backdrop-blur sm:text-sm sm:normal-case sm:tracking-normal">
                <AutoAwesome sx={{ fontSize: 18 }} />
                Your personal library
              </span>

              <p className="mt-6 text-sm font-semibold text-indigo-200">
                {getGreeting()} · {today}
              </p>
              <h1
                style={SERIF}
                className="mt-2 break-words text-[clamp(2.1rem,6vw,4rem)] font-bold leading-[1.05] tracking-tight"
              >
                Welcome back,
                <span className="block bg-gradient-to-r from-indigo-200 via-purple-200 to-amber-100 bg-clip-text italic text-transparent">
                  {firstName}
                </span>
              </h1>
              <p
                className={`mx-auto mt-4 max-w-xl text-base leading-7 lg:mx-0 ${
                  overdueLoans > 0 && !loading
                    ? "text-rose-200"
                    : "text-slate-300"
                }`}
              >
                {summary}
              </p>

              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <button
                  type="button"
                  onClick={() => navigate("/books")}
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-indigo-700 shadow-xl shadow-indigo-950/40 transition hover:-translate-y-0.5 hover:bg-indigo-50"
                >
                  <MenuBook fontSize="small" />
                  Browse books
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/my-loans")}
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-white/10 px-6 py-3 font-bold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
                >
                  My loans
                  <ArrowForward
                    fontSize="small"
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
              </div>
            </div>

            {/* Shelf visual */}
            <div className="relative mx-auto w-full max-w-sm sm:max-w-md">
              {loading || shelfLoans.length > 0 ? (
                <>
                  <div
                    aria-hidden
                    className="absolute inset-x-8 top-8 h-3/4 rounded-full bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur-3xl"
                  />
                  <div className="relative h-44 sm:h-56 lg:h-64">
                    {loading
                      ? FAN_POSITIONS.map((position, index) => (
                          <div
                            key={index}
                            className={`absolute w-[34%] ${position}`}
                          >
                            <div className="aspect-[2/3] animate-pulse rounded-lg bg-gradient-to-br from-indigo-400/30 to-purple-400/20 ring-1 ring-white/10" />
                          </div>
                        ))
                      : shelfLoans.map((loan, index) => (
                          <button
                            key={loan.id}
                            type="button"
                            onClick={() => openLoan(loan)}
                            aria-label={`View ${loan.bookTitle}`}
                            className={`group absolute w-[34%] transition-all duration-500 ease-out ${FAN_POSITIONS[index]}`}
                          >
                            <BookCover
                              src={coverOf(loan)}
                              alt={`Cover of ${loan.bookTitle}`}
                              className="w-full"
                            />
                          </button>
                        ))}
                  </div>
                </>
              ) : (
                <div className="grid h-44 place-items-center sm:h-56">
                  <div className="flex flex-col items-center gap-3 text-slate-300">
                    <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/15 backdrop-blur">
                      <AutoStories sx={{ fontSize: 40 }} />
                    </span>
                    <p className="text-sm">
                      Books you borrow will appear here.
                    </p>
                  </div>
                </div>
              )}

              {nextLoan && (
                <button
                  type="button"
                  onClick={() => openLoan(nextLoan)}
                  className="relative z-40 mx-auto -mt-4 flex w-full max-w-sm items-center gap-3 rounded-2xl bg-white/10 p-3 pr-4 text-left text-white shadow-2xl ring-1 ring-white/20 backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/15 sm:-mt-5"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg">
                    <Schedule fontSize="small" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                      {nextOverdue ? "Overdue now" : "Next return"}
                    </span>
                    <span
                      style={SERIF}
                      className="block truncate text-base font-bold"
                    >
                      {nextLoan.bookTitle}
                    </span>
                    <span className="block text-xs text-slate-300">
                      Due {formatDate(nextLoan.dueDate)}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${
                      nextOverdue
                        ? "bg-rose-400/20 text-rose-200 ring-rose-300/30"
                        : "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30"
                    }`}
                  >
                    {nextDays} {nextDays === 1 ? "day" : "days"}{" "}
                    {nextOverdue ? "late" : "left"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>

        {error && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => setRefreshKey((key) => key + 1)}
              >
                Retry
              </Button>
            }
            sx={{ borderRadius: 3 }}
          >
            {error}
          </Alert>
        )}

        {loading ? (
          <div
            className="space-y-5 sm:space-y-6"
            role="status"
            aria-label="Loading your library activity"
          >
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-36 rounded-3xl sm:h-40" />
              ))}
            </div>
            <Skeleton className="h-48 rounded-3xl" />
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        ) : dashboard ? (
          <>
            {/* ---------------- Stats ---------------- */}
            <div
              className="dash-rise grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
              style={{ animationDelay: ".08s" }}
            >
              {StateConfig({
                activeLoans: dashboard.activeLoans,
                activeReservations: dashboard.activeReservations,
                returnedBooks: dashboard.returnedBooks,
                overdueLoans: dashboard.overdueLoans,
                planName,
                maxBooksAllowed,
                maxReservationsAllowed,
              }).map((item) => (
                <StatesCard
                  key={item.id}
                  icon={item.icon}
                  value={item.value}
                  title={item.title}
                  subtitle={item.subtitle}
                  tone={item.tone}
                  max={item.max}
                  onClick={() => setActiveTab(STAT_TAB[item.id] ?? 0)}
                />
              ))}
            </div>

            {/* ---------------- Membership & capacity ---------------- */}
            <section
              aria-label="Membership and loan capacity"
              className="dash-rise relative overflow-hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-7"
              style={{ animationDelay: ".16s" }}
            >
              <div
                aria-hidden
                className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 blur-3xl"
              />
              <div className="relative flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
                <RingGauge value={activeLoans} max={maxBooksAllowed} />

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                    Membership &amp; loan capacity
                  </p>
                  <h2
                    style={SERIF}
                    className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl"
                  >
                    {planName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {maxBooksAllowed
                      ? `${activeLoans} of ${maxBooksAllowed} allowed active loans are in use.`
                      : "Choose a membership plan before checking out books."}
                  </p>

                  {maxBooksAllowed > 0 && (
                    <div className="mt-4 grid gap-4 text-left sm:grid-cols-2">
                      <MiniMeter
                        label="Active loans"
                        value={activeLoans}
                        max={maxBooksAllowed}
                      />
                      {maxReservationsAllowed > 0 && (
                        <MiniMeter
                          label="Reserved copies"
                          value={dashboard.activeReservations}
                          max={maxReservationsAllowed}
                        />
                      )}
                    </div>
                  )}
                </div>

                <div className="flex w-full flex-col items-center gap-3 md:w-auto md:items-end">
                  {membershipDaysLeft !== null && (
                    <Pill
                      plain
                      tone={membershipDaysLeft <= 7 ? "amber" : "indigo"}
                      icon={<CalendarMonth sx={{ fontSize: 15 }} />}
                    >
                      {membershipDaysLeft}{" "}
                      {membershipDaysLeft === 1 ? "day" : "days"} of membership
                      left
                    </Pill>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate("/subscriptions")}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition md:w-auto ${
                      dashboard.subscription
                        ? "bg-white text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
                        : "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-purple-200"
                    }`}
                  >
                    {dashboard.subscription ? "Manage plan" : "Choose a plan"}
                    <ArrowForward sx={{ fontSize: 16 }} />
                  </button>
                </div>
              </div>
            </section>

            {/* ---------------- Tabs ---------------- */}
            <section
              className="dash-rise overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100"
              style={{ animationDelay: ".24s" }}
            >
              <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/60 p-2.5 sm:p-4">
                <div
                  role="tablist"
                  aria-label="Dashboard sections"
                  onKeyDown={handleTabKeyDown}
                  className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-100/80 p-1 [scrollbar-width:none] sm:gap-1.5 sm:p-1.5"
                >
                  {TAB_META.map((tab, index) => {
                    const selected = activeTab === index;
                    const count = tabCounts[index];
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        id={`dashboard-tab-${index}`}
                        aria-selected={selected}
                        aria-controls="dashboard-panel"
                        tabIndex={selected ? 0 : -1}
                        onClick={() => setActiveTab(index)}
                        className={`flex min-w-fit flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-[13px] font-bold transition-all sm:gap-2 sm:px-4 sm:text-sm ${
                          selected
                            ? "bg-white text-indigo-700 shadow-md shadow-indigo-100 ring-1 ring-indigo-100"
                            : "text-slate-500 hover:bg-white/60 hover:text-slate-800"
                        }`}
                      >
                        <span className="hidden sm:flex">{tab.icon}</span>
                        <span className="sm:hidden">{tab.short}</span>
                        <span className="hidden sm:inline">{tab.label}</span>
                        {count !== null && count !== undefined && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                              selected
                                ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                role="tabpanel"
                id="dashboard-panel"
                aria-labelledby={`dashboard-tab-${activeTab}`}
                key={activeTab}
                className="dash-rise"
              >
                {activeTab === 0 && (
                  <CurrentLoans loans={dashboard.currentLoans} />
                )}
                {activeTab === 1 && (
                  <Reservation reservations={dashboard.reservations} />
                )}
                {activeTab === 2 && (
                  <ReadingHistory loans={dashboard.returnedLoans} />
                )}
                {activeTab === 3 && <Recommendation />}
              </div>
            </section>
          </>
        ) : (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white px-6 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
              <LibraryBooks />
            </span>
            <p style={SERIF} className="mt-5 text-xl font-bold text-slate-900">
              Dashboard data is unavailable
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Check your connection and try again.
            </p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes dash-rise {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: none; }
        }
        .dash-rise { animation: dash-rise .5s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .dash-rise { animation: none; }
        }
      `}</style>
    </main>
  );
};

export default Dashboard;
