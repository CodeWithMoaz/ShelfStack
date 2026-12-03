import React from "react";
import { ArrowForward, Person } from "@mui/icons-material";
import { useNavigate } from "react-router";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";

// Optional: add Playfair Display from Google Fonts in index.html.
const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

/** A cover drawn as a physical book. Size it with a width class. */
const BookCover = ({ src, alt, className = "" }) => (
  <div className={`relative aspect-[2/3] ${className}`}>
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="absolute inset-0 h-full w-full rounded-l-sm rounded-r-lg object-cover shadow-[0_18px_36px_-12px_rgba(15,23,42,0.55)] ring-1 ring-black/5"
    />
    <div className="pointer-events-none absolute inset-y-0 left-0 w-2 rounded-l-sm bg-gradient-to-r from-black/45 via-white/10 to-transparent" />
    <div className="pointer-events-none absolute inset-0 rounded-r-lg bg-gradient-to-tr from-transparent via-transparent to-white/25 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    <div
      className="pointer-events-none absolute -right-1 bottom-1 top-1 w-1 rounded-r-sm"
      style={PAGE_EDGES}
    />
  </div>
);

const AvailabilityBadge = ({ available, className = "" }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider shadow-sm ring-1 ${
      available
        ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
        : "bg-amber-50 text-amber-700 ring-amber-100"
    } ${className}`}
  >
    <span className="relative flex h-2 w-2">
      <span
        className={`absolute inline-flex h-full w-full rounded-full opacity-75 motion-safe:animate-ping ${
          available ? "bg-emerald-400" : "bg-amber-400"
        }`}
      />
      <span
        className={`relative inline-flex h-2 w-2 rounded-full ${
          available ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
    </span>
    {available ? "Available" : "Checked out"}
  </span>
);

const GenrePill = ({ children }) => (
  <span className="inline-flex max-w-full items-center truncate rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">
    {children}
  </span>
);

const BookCard = ({ book, layout = "grid" }) => {
  const navigate = useNavigate();
  const open = () => navigateToBookDetails(navigate, book);

  const total = Number(book.totalCopies) || 0;
  const available = Number(book.availableCopies) || 0;
  const isAvailable = available > 0;
  const percent = total > 0 ? Math.min(100, (available / total) * 100) : 0;

  const copiesBar = (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${
            isAvailable
              ? "from-indigo-500 to-purple-500"
              : "from-amber-400 to-orange-400"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {available} of {total} copies available
        </span>
        {book.isbn && <span className="truncate">ISBN {book.isbn}</span>}
      </div>
    </div>
  );

  /* ---------------- List layout ---------------- */
  if (layout === "list") {
    return (
      <article className="group relative flex gap-4 overflow-hidden rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition duration-300 hover:shadow-xl hover:shadow-indigo-100 motion-safe:hover:-translate-y-0.5 sm:gap-5 sm:p-5">
        <div
          aria-hidden
          className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${
            isAvailable
              ? "from-emerald-500 to-teal-400"
              : "from-amber-400 to-orange-400"
          }`}
        />
        <button
          type="button"
          aria-label={`View ${book.title}`}
          onClick={open}
          className="w-20 shrink-0 cursor-pointer self-start [perspective:900px] sm:w-28"
        >
          <div className="transition-transform duration-500 [transform-style:preserve-3d] motion-safe:group-hover:[transform:rotateY(-14deg)]">
            <BookCover
              src={book.coverImageUrl}
              alt={`Cover of ${book.title}`}
              className="w-full"
            />
          </div>
        </button>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {book.genreName && <GenrePill>{book.genreName}</GenrePill>}
            <AvailabilityBadge available={isAvailable} />
          </div>

          <button
            type="button"
            onClick={open}
            style={SERIF}
            className="mt-2 line-clamp-2 text-left text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-700 sm:text-xl"
          >
            {book.title}
          </button>
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
            <Person sx={{ fontSize: 16 }} />
            <span className="truncate">{book.author}</span>
          </p>

          {book.description && (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
              {book.description}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:mt-auto sm:flex-row sm:items-end sm:justify-between sm:pt-4">
            <div className="sm:max-w-xs sm:flex-1">{copiesBar}</div>
            <button
              type="button"
              onClick={open}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-gradient-to-r hover:from-indigo-600 hover:to-purple-600"
            >
              View book
              <ArrowForward sx={{ fontSize: 16 }} />
            </button>
          </div>
        </div>
      </article>
    );
  }

  /* ---------------- Grid layout ---------------- */
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100 transition duration-300 hover:shadow-2xl hover:shadow-indigo-100 motion-safe:hover:-translate-y-1">
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-slate-900">
        <img
          src={book.coverImageUrl}
          alt=""
          aria-hidden
          loading="lazy"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl saturate-150"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/60 to-purple-950/60" />

        <button
          type="button"
          aria-label={`View ${book.title}`}
          onClick={open}
          className="relative w-28 cursor-pointer [perspective:900px] sm:w-32"
        >
          <div className="transition-transform duration-500 [transform-style:preserve-3d] motion-safe:group-hover:[transform:rotateY(-16deg)_rotateX(3deg)]">
            <BookCover
              src={book.coverImageUrl}
              alt={`Cover of ${book.title}`}
              className="w-full"
            />
          </div>
        </button>

        <AvailabilityBadge
          available={isAvailable}
          className="absolute right-3 top-3"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        {book.genreName && (
          <div className="mb-2.5">
            <GenrePill>{book.genreName}</GenrePill>
          </div>
        )}

        <button
          type="button"
          onClick={open}
          style={SERIF}
          className="line-clamp-2 text-left text-xl font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-700"
        >
          {book.title}
        </button>

        <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
          <Person sx={{ fontSize: 16 }} />
          <span className="truncate">{book.author}</span>
        </p>

        {book.description && (
          <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">
            {book.description}
          </p>
        )}

        <div className="mt-auto pt-4">{copiesBar}</div>

        <button
          type="button"
          onClick={open}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-gradient-to-r hover:from-indigo-600 hover:to-purple-600 hover:shadow-lg hover:shadow-indigo-200"
        >
          View book
          <ArrowForward sx={{ fontSize: 16 }} />
        </button>
      </div>
    </article>
  );
};

export default BookCard;
