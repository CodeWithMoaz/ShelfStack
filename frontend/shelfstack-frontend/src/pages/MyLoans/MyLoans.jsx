import { Alert } from "@mui/material";
import {
  ArrowForward,
  AutoStories,
  ChevronLeft,
  ChevronRight,
  LibraryBooks,
} from "@mui/icons-material";
import React from "react";
import { useNavigate } from "react-router";
import { tabs } from "./tabs";
import LoanCard from "./LoanCard";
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

const CapacityRing = ({ used, max, percent }) => {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="capacity-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a5b4fc" />
            <stop offset="100%" stopColor="#d8b4fe" />
          </linearGradient>
        </defs>
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,.15)"
          strokeWidth="7"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="url(#capacity-ring)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          style={{ transition: "stroke-dashoffset .6s ease" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold">
        {used}/{max || "—"}
      </span>
    </div>
  );
};

const SkeletonLoan = () => (
  <div className="animate-pulse overflow-hidden rounded-3xl bg-white ring-1 ring-slate-100">
    <div className="h-1.5 bg-slate-200" />
    <div className="flex gap-4 p-5">
      <div className="h-[108px] w-[72px] shrink-0 rounded-lg bg-slate-200" />
      <div className="flex-1 space-y-3 py-1">
        <div className="h-4 w-24 rounded-full bg-slate-200" />
        <div className="h-5 w-2/3 rounded-full bg-slate-200" />
        <div className="h-4 w-1/3 rounded-full bg-slate-100" />
        <div className="h-4 w-1/2 rounded-full bg-slate-100" />
      </div>
    </div>
  </div>
);

const MyLoans = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = React.useState(0);
  const [loans, setLoans] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [totalLoans, setTotalLoans] = React.useState(0);
  const [refreshKey] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [planSummary, setPlanSummary] = React.useState(null);
  const [activeLoanCopies, setActiveLoanCopies] = React.useState([]);
  const [summaryError, setSummaryError] = React.useState("");
  const firstPageRender = React.useRef(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    const status = tabs[activeTab].value;
    const params = new URLSearchParams({ page: String(page), size: "20" });
    if (status) params.set("status", status);

    apiRequest(`/api/book-loans/my?${params.toString()}`)
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid loan list.");
        }
        if (active) {
          setLoans(result.content);
          setTotalPages(result.totalPages || 0);
          setTotalLoans(result.totalElements || 0);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setLoans([]);
          setError(
            getApiErrorMessage(requestError, "Could not load your loans."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, page, refreshKey]);

  React.useEffect(() => {
    let active = true;
    const subscriptionRequest = apiRequest(
      "/api/subscriptions/user/active",
    ).catch((requestError) => {
      const message = getApiErrorMessage(requestError, "");
      if (/no active subscription found/i.test(message)) return null;
      throw requestError;
    });

    const activeLoansRequest = (async () => {
      const checkedOutPage = await apiRequest(
        "/api/book-loans/my?status=CHECKED_OUT&page=0&size=100",
      );
      const overduePage = await apiRequest(
        "/api/book-loans/my?status=OVERDUE&page=0&size=100",
      );
      if (
        !Array.isArray(checkedOutPage?.content) ||
        !Array.isArray(overduePage?.content)
      ) {
        throw new Error("The server returned invalid active loan data.");
      }
      return [...checkedOutPage.content, ...overduePage.content];
    })();

    Promise.all([subscriptionRequest, activeLoansRequest])
      .then(([subscription, activeLoans]) => {
        if (active) {
          setPlanSummary(subscription);
          setActiveLoanCopies(activeLoans);
          setSummaryError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setPlanSummary(null);
          setActiveLoanCopies([]);
          setSummaryError(
            getApiErrorMessage(
              requestError,
              "Could not load your plan and copy limits.",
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

  const maxBooksAllowed = Number(planSummary?.maxBookAllowed || 0);
  const maxCopiesPerBook = Number(planSummary?.maxCopiesPerBook || 0);
  const activeLoanCount = activeLoanCopies.length;
  const activeLoanProgress = maxBooksAllowed
    ? Math.min((activeLoanCount / maxBooksAllowed) * 100, 100)
    : 0;

  // Up to three different titles for the cover fan in the hero
  const heroLoans = [
    ...new Map(
      (activeLoanCopies.length ? activeLoanCopies : loans).map((loan) => [
        loan.bookId,
        loan,
      ]),
    ).values(),
  ].slice(0, 3);
  const getCover = (loan) => loan.bookCoverImage || getBookCover(loan.bookId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/70">
      {/* ---------------- Hero ---------------- */}
      <header className="relative isolate overflow-hidden bg-slate-950 text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {heroLoans[0] && (
            <img
              src={getCover(heroLoans[0])}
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
              ShelfStack loans
            </span>

            <h1
              style={SERIF}
              className="mt-5 text-[clamp(2.1rem,5.5vw,3.75rem)] font-bold leading-[1.05] tracking-tight"
            >
              Your borrowed books
              <span className="block bg-gradient-to-r from-indigo-200 via-purple-200 to-amber-100 bg-clip-text italic text-transparent">
                and their due dates.
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-300 lg:mx-0">
              Track due dates and loan history. Library staff handle renewals
              and record returns from the loan desk.
            </p>

            {/* Capacity */}
            <div className="mx-auto mt-7 flex max-w-md items-center gap-4 rounded-3xl bg-white/10 p-4 text-left ring-1 ring-white/20 backdrop-blur lg:mx-0">
              <CapacityRing
                used={activeLoanCount}
                max={maxBooksAllowed}
                percent={activeLoanProgress}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-indigo-200">
                  {planSummary?.planName || "Membership"}
                </p>
                <p className="text-lg font-extrabold leading-tight">
                  Loan capacity
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-300">
                  Each loan is one copy. Up to {maxCopiesPerBook || "—"} copies
                  of the same title.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs font-semibold text-indigo-100 lg:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                <LibraryBooks sx={{ fontSize: 15 }} />
                {totalLoans} {totalLoans === 1 ? "loan" : "loans"}
              </span>
            </div>
          </div>

          {/* Fan of covers: lift, tilt and open on click */}
          {heroLoans.length > 0 && (
            <div className="relative mx-auto hidden h-64 w-full max-w-sm lg:block">
              <div
                aria-hidden
                className="absolute inset-x-8 top-8 h-3/4 rounded-full bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur-3xl"
              />
              {heroLoans.map((loan, index) => (
                <button
                  key={loan.bookId}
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
                  className={`group absolute w-[34%] cursor-pointer transition-all duration-500 ease-out ${FAN_POSITIONS[index]}`}
                >
                  <div className="relative aspect-[2/3]">
                    <img
                      src={getCover(loan)}
                      alt={`Cover of ${loan.bookTitle}`}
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

      {/* ---------------- Sticky tab bar ---------------- */}
      <div className="z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl md:sticky md:top-[78px]">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="Loan tabs"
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
                  onClick={() => {
                    setPage(0);
                    setActiveTab(index);
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-bold transition ${
                    selected
                      ? "bg-white text-indigo-700 shadow-md shadow-indigo-100 ring-1 ring-indigo-100"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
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
              ? "Loading loans..."
              : `Showing ${loans.length} of ${totalLoans} loans`}
          </p>
        </div>
      </div>

      {/* ---------------- Results ---------------- */}
      <div className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
        {summaryError && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 3 }}>
            {summaryError}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <div
            className="grid grid-cols-1 gap-4 2xl:grid-cols-2"
            role="status"
            aria-label="Loading loans"
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonLoan key={i} />
            ))}
          </div>
        ) : loans.length === 0 ? (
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
                No loans in this category
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Borrow a book from the catalog and it will appear here.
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
          <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
            {loans.map((loan) => {
              const copiesOfTitle = activeLoanCopies.filter(
                (activeLoan) =>
                  Number(activeLoan.bookId) === Number(loan.bookId),
              );
              const copyNumber = copiesOfTitle.findIndex(
                (activeLoan) => activeLoan.id === loan.id,
              );
              return (
                <LoanCard
                  key={loan.id}
                  loan={loan}
                  onPayFine={() => navigate("/my-fines")}
                  activeCopiesOfTitle={copiesOfTitle.length}
                  copyNumber={copyNumber >= 0 ? copyNumber + 1 : null}
                  maxCopiesPerBook={maxCopiesPerBook}
                />
              );
            })}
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
    </div>
  );
};

export default MyLoans;
