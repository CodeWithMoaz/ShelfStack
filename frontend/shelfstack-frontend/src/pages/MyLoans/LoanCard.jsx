import {
  ArrowForward,
  AssignmentReturn,
  CalendarToday,
  Numbers,
  Person,
} from "@mui/icons-material";
import PaymentIcon from "@mui/icons-material/Payment";
import { useNavigate } from "react-router";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import { getBookCover } from "../../assets/books/bookCovers";
import { formatEgyptianCurrency } from "../../utils/currency";

// Same serif as the catalog page.
const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

// badge: status pill, bar: gradient strip on top of the card
const statusStyles = {
  CHECKED_OUT: {
    label: "Checked out",
    badge: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100",
    bar: "from-indigo-500 to-purple-500",
  },
  OVERDUE: {
    label: "Overdue",
    badge: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
    bar: "from-rose-500 to-orange-400",
  },
  RETURNED: {
    label: "Returned",
    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
    bar: "from-emerald-400 to-teal-400",
  },
  LOST: {
    label: "Lost",
    badge: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
    bar: "from-rose-500 to-pink-500",
  },
  DAMAGED: {
    label: "Damaged",
    badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-100",
    bar: "from-amber-400 to-orange-400",
  },
};

const formatDate = (date) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString() : "—";

const daysUntil = (date) => {
  if (!date) return null;
  const today = new Date().setHours(0, 0, 0, 0);
  return Math.ceil((new Date(`${date}T00:00:00`) - today) / 86400000);
};

// How much of the loan period has passed, 0-100 (null if dates are missing)
const loanProgress = (checkoutDate, dueDate) => {
  if (!checkoutDate || !dueDate) return null;
  const start = new Date(`${checkoutDate}T00:00:00`).getTime();
  const end = new Date(`${dueDate}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
  return Math.min(
    Math.max(((Date.now() - start) / (end - start)) * 100, 0),
    100,
  );
};

const DateItem = ({ label, icon, value, hint, hintWarn }) => (
  <div className="min-w-0">
    <p className="text-xs font-semibold text-slate-400">{label}</p>
    <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
      {icon}
      <span className="truncate">{value}</span>
    </p>
    {hint && (
      <p
        className={`mt-0.5 text-xs font-bold ${
          hintWarn ? "text-rose-600" : "text-slate-400"
        }`}
      >
        {hint}
      </p>
    )}
  </div>
);

const LoanCard = ({
  loan,
  onPayFine,
  activeCopiesOfTitle = 0,
  copyNumber = null,
  maxCopiesPerBook = 0,
}) => {
  const navigate = useNavigate();
  const status = statusStyles[loan.status] || {
    label: loan.status || "Unknown",
    badge: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
    bar: "from-slate-300 to-slate-400",
  };
  const overdueDays = Number(loan.overdueDays ?? 0);
  const isActiveLoan = ["CHECKED_OUT", "OVERDUE"].includes(loan.status);

  const openBook = () =>
    navigateToBookDetails(navigate, {
      ...loan,
      id: loan.bookId,
      title: loan.bookTitle,
      author: loan.bookAuthor,
    });

  let dueHint = null;
  let dueWarn = false;
  if (loan.status === "CHECKED_OUT") {
    const left = daysUntil(loan.dueDate);
    if (left !== null) {
      if (left < 0) {
        dueHint = "Past the due date";
        dueWarn = true;
      } else if (left === 0) {
        dueHint = "Due today";
        dueWarn = true;
      } else if (left === 1) {
        dueHint = "Due tomorrow";
        dueWarn = true;
      } else {
        dueHint = `${left} days left`;
        dueWarn = left <= 3;
      }
    }
  }

  const progress = isActiveLoan
    ? loanProgress(loan.checkoutDate, loan.dueDate)
    : null;
  const progressWarn = loan.status === "OVERDUE" || dueWarn;

  const calendarIcon = (
    <CalendarToday sx={{ fontSize: 14, color: "primary.main" }} />
  );

  return (
    <article className="group/card overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-100">
      <div className={`h-1.5 bg-gradient-to-r ${status.bar}`} />

      <div className="p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-6">
          {/* Cover + title block (side by side on mobile) */}
          <div className="flex gap-4 md:contents">
            <button
              type="button"
              aria-label={`View ${loan.bookTitle}`}
              onClick={openBook}
              className="relative h-[108px] w-[72px] shrink-0 transition-transform duration-300 hover:-translate-y-1 hover:-rotate-2 sm:h-[120px] sm:w-20 md:h-[132px] md:w-[88px]"
            >
              <img
                src={loan.bookCoverImage || getBookCover(loan.bookId)}
                alt={`Cover of ${loan.bookTitle}`}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = getBookCover(loan.bookId);
                }}
                className="h-full w-full rounded-l-sm rounded-r-lg bg-slate-100 object-cover shadow-[0_18px_30px_-10px_rgba(15,23,42,0.55)] ring-1 ring-black/10"
              />
              <span className="pointer-events-none absolute inset-y-0 left-0 w-2 rounded-l-sm bg-gradient-to-r from-black/45 via-white/10 to-transparent" />
              <span
                aria-hidden
                className="pointer-events-none absolute -right-1 bottom-1 top-1 w-1 rounded-r-sm"
                style={PAGE_EDGES}
              />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${status.badge}`}
                >
                  {status.label}
                </span>
                {isActiveLoan &&
                  copyNumber != null &&
                  activeCopiesOfTitle > 1 && (
                    <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-purple-700 ring-1 ring-purple-100">
                      Copy {copyNumber} of {activeCopiesOfTitle}
                    </span>
                  )}
                {isActiveLoan && activeCopiesOfTitle > 0 && (
                  <span className="rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
                    {activeCopiesOfTitle} / {maxCopiesPerBook || "—"} title
                    copies
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={openBook}
                style={SERIF}
                className="mt-2 line-clamp-2 text-left text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-600 sm:text-xl"
              >
                {loan.bookTitle}
              </button>

              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                <Person sx={{ fontSize: 16, color: "#818cf8" }} />
                <span className="truncate">{loan.bookAuthor}</span>
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                <Numbers sx={{ fontSize: 14 }} />
                ISBN {loan.bookIsbn}
              </p>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100 md:w-60 md:grid-cols-1 lg:w-64 lg:grid-cols-2">
            <DateItem
              label="Checkout date"
              icon={calendarIcon}
              value={formatDate(loan.checkoutDate)}
            />
            <DateItem
              label="Due date"
              icon={calendarIcon}
              value={formatDate(loan.dueDate)}
              hint={dueHint}
              hintWarn={dueWarn}
            />
            {loan.returnDate && (
              <DateItem
                label="Return date"
                icon={
                  <AssignmentReturn sx={{ fontSize: 14, color: "#10B981" }} />
                }
                value={formatDate(loan.returnDate)}
              />
            )}
            {progress !== null && (
              <div className="col-span-2 md:col-span-1 lg:col-span-2">
                <div
                  role="progressbar"
                  aria-label="Loan period used"
                  aria-valuenow={Math.round(progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 overflow-hidden rounded-full bg-slate-200"
                >
                  <div
                    className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${
                      progressWarn
                        ? "from-rose-500 to-orange-400"
                        : "from-indigo-500 to-purple-500"
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {loan.notes && (
          <div className="mt-4 rounded-2xl bg-indigo-50/70 px-3.5 py-2.5 text-sm italic text-slate-600 ring-1 ring-indigo-100">
            <strong className="not-italic text-indigo-700">Note:</strong>{" "}
            {loan.notes}
          </div>
        )}

        {loan.status === "OVERDUE" && (
          <div className="mt-4 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-800 ring-1 ring-rose-100">
            This book is {Math.max(overdueDays, 0)}{" "}
            {overdueDays === 1 ? "day" : "days"} overdue. Please return it as
            soon as possible.
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={openBook}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
          >
            View book details
            <ArrowForward sx={{ fontSize: 16 }} />
          </button>

          {loan.fineAmount > 0 && !loan.finePaid && (
            <button
              type="button"
              onClick={() => onPayFine(loan)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-rose-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-rose-200"
            >
              <PaymentIcon sx={{ fontSize: 18 }} />
              Pay fine {formatEgyptianCurrency(loan.fineAmount)}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default LoanCard;
