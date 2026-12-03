import {
  ArrowForward,
  CalendarToday,
  CheckCircle,
  Numbers,
  Payment,
  Person,
} from "@mui/icons-material";
import { useNavigate } from "react-router";
import { getBookCover } from "../../assets/books/bookCovers";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import { formatEgyptianCurrency } from "../../utils/currency";
import { BookCover, SERIF } from "../shared/LibraryLayout";

const formatDate = (date) =>
  date
    ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

const FineCard = ({ fine, onPay }) => {
  const navigate = useNavigate();
  const outstanding = fine.status === "OUTSTANDING";
  const overdue = Boolean(fine.overdue);
  const statusLabel = overdue
    ? "Overdue"
    : outstanding
      ? "Outstanding"
      : "Paid";

  const badge = overdue
    ? "bg-red-50 text-red-700 ring-red-100"
    : outstanding
      ? "bg-amber-50 text-amber-800 ring-amber-100"
      : "bg-emerald-50 text-emerald-700 ring-emerald-100";
  const glow = overdue
    ? "from-red-100 to-rose-100"
    : outstanding
      ? "from-amber-100 to-orange-100"
      : "from-emerald-100 to-teal-100";

  const cover = fine.bookCoverImageUrl || getBookCover(fine.bookId);

  const openBook = () =>
    navigateToBookDetails(navigate, {
      ...fine,
      id: fine.bookId,
      title: fine.bookTitle,
      author: fine.bookAuthor,
      cover,
    });

  return (
    <article className="group relative overflow-hidden rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-indigo-100 sm:p-5">
      <div
        aria-hidden
        className={`absolute -right-16 -top-16 h-44 w-44 rounded-full bg-gradient-to-br ${glow} opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100`}
      />

      <div className="relative grid gap-5 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-6">
        {/* Cover + title */}
        <div className="flex gap-4 md:contents">
          <button
            type="button"
            aria-label={`View ${fine.bookTitle}`}
            onClick={openBook}
            className="relative w-20 shrink-0 [perspective:900px] sm:w-24 md:w-28"
          >
            <div className="transition-transform duration-500 [transform-style:preserve-3d] motion-safe:group-hover:[transform:rotateY(-14deg)]">
              <BookCover
                src={cover}
                alt={`Cover of ${fine.bookTitle}`}
                className="w-full"
                onError={(event) => {
                  if (fine.bookCoverImageUrl) {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = getBookCover(fine.bookId);
                  }
                }}
              />
            </div>
          </button>

          <div className="min-w-0 flex-1">
            <span
              className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 ${badge}`}
            >
              {statusLabel}
            </span>
            <button
              type="button"
              onClick={openBook}
              style={SERIF}
              className="mt-2 line-clamp-2 block text-left text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-700 sm:text-xl"
            >
              {fine.bookTitle}
            </button>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
              <Person sx={{ fontSize: 16 }} />
              <span className="truncate">
                {fine.bookAuthor || "Author not listed"}
              </span>
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
              <Numbers sx={{ fontSize: 14 }} />
              ISBN {fine.bookIsbn}
            </p>
          </div>
        </div>

        {/* Fine details */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100 md:w-72 md:grid-cols-1 lg:w-80 lg:grid-cols-2">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Reason</p>
            <p className="mt-0.5 break-words text-sm font-bold text-slate-800">
              {fine.reason}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Issued on</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <CalendarToday sx={{ fontSize: 14, color: "#6366f1" }} />
              <span className="truncate">{fine.issuedDate}</span>
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {fine.paidDate ? "Paid on" : "Payment due"}
            </p>
            <p
              className={`mt-0.5 text-sm font-bold ${
                overdue
                  ? "text-red-600"
                  : outstanding
                    ? "text-amber-700"
                    : "text-slate-800"
              }`}
            >
              {fine.paidDate || formatDate(fine.dueDate)}
            </p>
            {overdue && (
              <p className="text-xs font-semibold text-red-600">
                Past the deadline
              </p>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Amount</p>
            <p
              className={`mt-0.5 text-lg font-extrabold leading-tight ${
                outstanding ? "text-red-600" : "text-emerald-600"
              }`}
            >
              {formatEgyptianCurrency(fine.amount)}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        {fine.bookId && (
          <button
            type="button"
            onClick={openBook}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-gradient-to-r hover:from-indigo-600 hover:to-purple-600"
          >
            View book
            <ArrowForward sx={{ fontSize: 16 }} />
          </button>
        )}
        {outstanding ? (
          <button
            type="button"
            onClick={() => onPay(fine.id)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-900/30 transition hover:-translate-y-0.5 hover:shadow-purple-900/40"
          >
            <Payment sx={{ fontSize: 18 }} />
            Pay {formatEgyptianCurrency(fine.amount)}
          </button>
        ) : (
          <span className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-700 ring-1 ring-emerald-100">
            <CheckCircle sx={{ fontSize: 18 }} />
            Paid
          </span>
        )}
      </div>
    </article>
  );
};

export default FineCard;
