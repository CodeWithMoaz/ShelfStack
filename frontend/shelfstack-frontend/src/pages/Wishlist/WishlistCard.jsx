import { ArrowForward, Favorite, Person } from "@mui/icons-material";
import { useNavigate } from "react-router";
import { getBookCover } from "../../assets/books/bookCovers";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import { formatEgyptianCurrency } from "../../utils/currency";
import { BookCover, PulseDot, SERIF } from "../shared/LibraryLayout";

const WishlistCard = ({ book, onRemove }) => {
  const navigate = useNavigate();
  const available = book.availableCopies > 0;
  const openBook = () => navigateToBookDetails(navigate, book);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-indigo-100">
      {/* Cover stage */}
      <div className="relative flex justify-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-purple-900 px-6 pb-6 pt-8">
        <div
          aria-hidden
          className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-indigo-400/30 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-purple-400/30 blur-3xl"
        />

        <button
          type="button"
          aria-label={`View ${book.title}`}
          onClick={openBook}
          className="relative w-32 [perspective:900px] sm:w-36"
        >
          <div className="transition-transform duration-500 [transform-style:preserve-3d] motion-safe:group-hover:[transform:rotateY(-14deg)]">
            <BookCover
              src={book.coverImageUrl || getBookCover(book.id)}
              alt={`Cover of ${book.title}`}
              className="w-full"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onRemove(book)}
          aria-label={`Remove ${book.title} from wishlist`}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-rose-300 ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20 hover:text-rose-200"
        >
          <Favorite fontSize="small" />
        </button>

        <span
          className={`absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold ring-1 ring-white/25 backdrop-blur ${
            available ? "text-emerald-100" : "text-amber-100"
          }`}
        >
          <PulseDot available={available} />
          {available ? "Available" : "Waitlist"}
        </span>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="w-fit rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">
            {book.genre}
          </span>
          {book.addedAt && (
            <span className="text-xs text-slate-400">Added {book.addedAt}</span>
          )}
        </div>

        <button
          type="button"
          onClick={openBook}
          style={SERIF}
          className="mt-3 line-clamp-2 text-left text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-700"
        >
          {book.title}
        </button>

        <p className="mt-1 flex min-w-0 items-center gap-1 text-sm text-slate-500">
          <Person sx={{ fontSize: 16 }} />
          <span className="truncate">{book.author}</span>
        </p>

        <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">
          {book.description}
        </p>

        <p
          className={`mt-auto flex items-center gap-1.5 pt-4 text-xs font-semibold ${
            available ? "text-emerald-700" : "text-amber-700"
          }`}
        >
          <PulseDot available={available} />
          {book.availableCopies}/{book.totalCopies} copies available
        </p>

        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-slate-900">
            {book.price == null
              ? "Price not listed"
              : formatEgyptianCurrency(book.price)}
          </span>
          <button
            type="button"
            onClick={openBook}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-gradient-to-r hover:from-indigo-600 hover:to-purple-600"
          >
            View book
            <ArrowForward sx={{ fontSize: 14 }} />
          </button>
        </div>
      </div>
    </article>
  );
};

export default WishlistCard;
