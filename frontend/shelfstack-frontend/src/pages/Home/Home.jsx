import React from "react";
import { useNavigate } from "react-router";
import {
  ArrowForward,
  AutoStories,
  CalendarMonth,
  CheckCircle,
  FavoriteBorder,
  LibraryBooks,
  MenuBook,
  NotificationsActive,
  Person,
} from "@mui/icons-material";
import { Alert } from "@mui/material";
import { getBookCover } from "../../assets/books/bookCovers";
import { navigateToBookDetails } from "../BookDetails/navigateToBookDetails";
import ColorModeToggle from "../../ColorModeToggle";
import { apiRequest, getApiErrorMessage } from "../../api/client";

/* ------------------------------------------------------------------ */
/* Shared look (matches BookDetails)                                   */
/* ------------------------------------------------------------------ */

// Optional: add Playfair Display from Google Fonts in index.html.
const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

const scrollToSection = (id) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

/** A cover rendered as a physical book: spine shading, page edges, gloss. */
const BookCover = ({ src, alt, className = "" }) => (
  <div className={`relative aspect-[2/3] ${className}`}>
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="absolute inset-0 h-full w-full rounded-l-sm rounded-r-lg object-cover shadow-[0_25px_50px_-12px_rgba(0,0,0,0.6)] ring-1 ring-black/5"
    />
    <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 rounded-l-sm bg-gradient-to-r from-black/45 via-white/10 to-transparent" />
    <div className="pointer-events-none absolute inset-0 rounded-r-lg bg-gradient-to-tr from-transparent via-transparent to-white/25 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    <div
      className="pointer-events-none absolute -right-1 bottom-1 top-1 w-1 rounded-r-sm"
      style={PAGE_EDGES}
    />
  </div>
);

const PulseDot = ({ available }) => (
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
);

// Index 0 (newest) sits in front, centred; the others fan out behind it.
const FAN_POSITIONS = [
  "left-1/2 top-0 z-30 -translate-x-1/2 hover:-translate-y-3",
  "left-[4%] top-[12%] z-10 -rotate-[11deg] hover:-translate-y-3 hover:-rotate-[6deg] sm:left-[8%]",
  "right-[4%] top-[12%] z-20 rotate-[11deg] hover:-translate-y-3 hover:rotate-[6deg] sm:right-[8%]",
];

const FEATURES = [
  {
    icon: <LibraryBooks />,
    title: "Track your loans",
    text: "See what you’ve borrowed, when it’s due, and what’s overdue at a glance.",
    tone: "from-indigo-500 to-blue-500",
  },
  {
    icon: <CalendarMonth />,
    title: "Manage reservations",
    text: "Reserve available copies in seconds — a librarian approves and creates the loan.",
    tone: "from-purple-500 to-fuchsia-500",
  },
  {
    icon: <FavoriteBorder />,
    title: "Save your favorites",
    text: "Build a wishlist and get notified when a borrowed book is back on the shelf.",
    tone: "from-emerald-600 to-amber-600",
  },
];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const Home = () => {
  const navigate = useNavigate();
  const [featuredBooks, setFeaturedBooks] = React.useState([]);
  const [catalogError, setCatalogError] = React.useState("");
  const [loadingBooks, setLoadingBooks] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    apiRequest("/api/books?page=0&size=3&sortBy=createdAt&sortDirection=DESC")
      .then((result) => {
        if (!Array.isArray(result?.content)) {
          throw new Error("The server returned an invalid book catalog.");
        }
        if (active) {
          setFeaturedBooks(
            result.content.map((book) => {
              const availableCopies = Number(book.availableCopies) || 0;
              return {
                ...book,
                available: availableCopies > 0,
                genre: book.genreName || "Collection",
                copies:
                  availableCopies > 0
                    ? `${availableCopies} ${
                        availableCopies === 1 ? "copy" : "copies"
                      } available`
                    : "Currently borrowed",
                cover: book.coverImageUrl || getBookCover(book.id),
              };
            }),
          );
        }
      })
      .catch((requestError) => {
        if (active) {
          setCatalogError(
            getApiErrorMessage(requestError, "Could not load featured books."),
          );
        }
      })
      .finally(() => {
        if (active) setLoadingBooks(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const newest = featuredBooks[0];
  const openBook = (book) => navigateToBookDetails(navigate, book);

  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-slate-950 text-slate-900">
      {/* Ambient backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[120dvh] overflow-hidden"
      >
        {newest && (
          <img
            src={newest.cover}
            alt=""
            className="h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-indigo-950/80 to-purple-950/90" />
        <div className="absolute -left-32 top-24 h-[28rem] w-[28rem] rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-purple-500/25 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <a
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-white"
            aria-label="ShelfStack home"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-950/50 ring-1 ring-white/20">
              <MenuBook fontSize="small" />
            </span>
            <span className="text-lg font-extrabold tracking-tight sm:text-xl">
              ShelfStack
            </span>
          </a>

          <nav className="hidden items-center gap-1 text-sm font-medium text-slate-300 md:flex">
            {[
              ["features", "Features"],
              ["collection", "Collection"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white"
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="rounded-full bg-white/10 ring-1 ring-white/15">
              <ColorModeToggle />
            </span>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white sm:block"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-indigo-900/40 transition hover:-translate-y-0.5 hover:shadow-purple-900/50"
            >
              <span className="sm:hidden">Join</span>
              <span className="hidden sm:inline">Create account</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero — fills the first screen on desktop */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:py-10 lg:px-8">
        <div className="text-center text-white lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-100 ring-1 ring-white/20 backdrop-blur sm:text-sm sm:normal-case sm:tracking-normal">
            <AutoStories sx={{ fontSize: 18 }} />
            Your next chapter starts here
          </span>

          <h1
            style={SERIF}
            className="mx-auto mt-6 max-w-2xl text-[clamp(2.5rem,7vw,4.75rem)] font-bold leading-[1.05] tracking-tight lg:mx-0"
          >
            Find a book.
            <span className="block bg-gradient-to-r from-indigo-200 via-purple-200 to-amber-100 bg-clip-text italic text-transparent">
              Find your next world.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8 lg:mx-0">
            Discover stories, explore new ideas, and keep your reading life
            organized with ShelfStack — your library, all in one place.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-indigo-700 shadow-xl shadow-indigo-950/40 transition hover:-translate-y-0.5 hover:bg-indigo-50"
            >
              Get started
              <ArrowForward
                fontSize="small"
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="rounded-full bg-white/10 px-7 py-3.5 font-bold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"
            >
              I already have an account
            </button>
          </div>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-300 lg:justify-start">
            {[
              "Track your loans",
              "Manage reservations",
              "Save your favorites",
            ].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <CheckCircle sx={{ fontSize: 18, color: "#6ee7b7" }} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Fanned book stack */}
        <div className="relative mx-auto w-full max-w-md sm:max-w-lg">
          <div
            aria-hidden
            className="absolute inset-x-8 top-10 h-3/4 rounded-full bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur-3xl"
          />

          <div className="relative h-[clamp(15rem,52vw,22rem)] lg:h-[min(54dvh,26rem)]">
            {loadingBooks
              ? FAN_POSITIONS.map((position, index) => (
                  <div key={index} className={`absolute ${position} w-[34%]`}>
                    <div className="aspect-[2/3] animate-pulse rounded-lg bg-gradient-to-br from-indigo-400/30 to-purple-400/20 ring-1 ring-white/10" />
                  </div>
                ))
              : featuredBooks.slice(0, 3).map((book, index) => (
                  <button
                    key={book.id ?? book.title}
                    type="button"
                    onClick={() => openBook(book)}
                    aria-label={`View ${book.title}`}
                    className={`group absolute w-[34%] transition-all duration-500 ease-out ${FAN_POSITIONS[index]}`}
                  >
                    <BookCover
                      src={book.cover}
                      alt={`Cover of ${book.title}`}
                      className="w-full"
                    />
                  </button>
                ))}

            {!loadingBooks && featuredBooks.length === 0 && (
              <div className="absolute inset-0 grid place-items-center">
                <div className="flex flex-col items-center gap-3 text-slate-300">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                    <MenuBook sx={{ fontSize: 32 }} />
                  </span>
                  <p className="text-sm">New arrivals will appear here.</p>
                </div>
              </div>
            )}
          </div>

          {/* Floating "newest arrival" glass card */}
          {newest && (
            <button
              type="button"
              onClick={() => openBook(newest)}
              className="relative z-40 mx-auto -mt-6 flex w-full max-w-sm items-center gap-3 rounded-2xl bg-white/10 p-3 pr-4 text-left text-white shadow-2xl ring-1 ring-white/20 backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/15 sm:-mt-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg">
                <NotificationsActive fontSize="small" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                  Newest arrival
                </span>
                <span
                  style={SERIF}
                  className="block truncate text-base font-bold"
                >
                  {newest.title}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-slate-300">
                  <PulseDot available={newest.available} />
                  {newest.copies}
                </span>
              </span>
              <ArrowForward
                fontSize="small"
                className="shrink-0 text-indigo-200"
              />
            </button>
          )}
        </div>

        {/* Scroll cue (desktop) */}
        <button
          type="button"
          onClick={() => scrollToSection("features")}
          className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs font-medium uppercase tracking-widest text-slate-400 transition hover:text-white lg:flex"
        >
          Explore
          <span className="flex h-9 w-5 justify-center rounded-full ring-1 ring-white/30">
            <span className="mt-1.5 h-2 w-1 rounded-full bg-white/70 motion-safe:animate-bounce" />
          </span>
        </button>
      </section>

      {/* Paper sheet — rest of the page */}
      <div className="relative z-10 rounded-t-[2.5rem] bg-slate-50 shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.5)]">
        {/* Features */}
        <section
          id="features"
          className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8"
        >
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
              Everything in one place
            </p>
            <h2
              style={SERIF}
              className="mx-auto mt-2 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl"
            >
              Your reading life, beautifully organized
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1 hover:shadow-xl last:sm:col-span-2 last:lg:col-span-1"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.tone} text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}
                >
                  {feature.icon}
                </span>
                <h3 className="mt-5 text-lg font-extrabold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {feature.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recently added */}
        <section
          id="collection"
          className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
                From the collection
              </p>
              <h2 style={SERIF} className="mt-2 text-3xl font-bold sm:text-4xl">
                Recently added to the catalog
              </h2>
            </div>
            <p className="max-w-md text-slate-500">
              Explore the live catalog and sign in when you’re ready to manage
              loans, reservations, and saved books.
            </p>
          </div>

          {catalogError && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
              {catalogError}
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {loadingBooks &&
              [0, 1, 2].map((key) => (
                <div
                  key={key}
                  className="flex gap-4 rounded-3xl bg-white p-4 ring-1 ring-slate-100"
                >
                  <div className="aspect-[2/3] w-28 shrink-0 animate-pulse rounded-lg bg-slate-200" />
                  <div className="flex flex-1 flex-col gap-2 py-2">
                    <div className="h-3 w-16 animate-pulse rounded-full bg-slate-200" />
                    <div className="h-4 w-3/4 animate-pulse rounded-full bg-slate-200" />
                    <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-200" />
                  </div>
                </div>
              ))}

            {featuredBooks.map((book) => (
              <article
                key={book.id ?? book.title}
                className="group relative flex gap-4 overflow-hidden rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-indigo-100"
              >
                <div
                  aria-hidden
                  className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                />
                <button
                  type="button"
                  aria-label={`View ${book.title}`}
                  onClick={() => openBook(book)}
                  className="relative w-28 shrink-0 [perspective:900px] sm:w-32"
                >
                  <div className="transition-transform duration-500 [transform-style:preserve-3d] motion-safe:group-hover:[transform:rotateY(-14deg)]">
                    <BookCover
                      src={book.cover}
                      alt={`Cover of ${book.title}`}
                      className="w-full"
                    />
                  </div>
                </button>

                <div className="relative flex min-w-0 flex-1 flex-col py-1">
                  <span className="w-fit rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">
                    {book.genre}
                  </span>
                  <button
                    type="button"
                    onClick={() => openBook(book)}
                    style={SERIF}
                    className="mt-2 line-clamp-2 text-left text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-700"
                  >
                    {book.title}
                  </button>
                  <p className="mt-1 flex min-w-0 items-center gap-1 text-sm text-slate-500">
                    <Person sx={{ fontSize: 16 }} />
                    <span className="truncate">{book.author}</span>
                  </p>
                  <p
                    className={`mt-auto flex items-center gap-1.5 pt-3 text-xs font-semibold ${
                      book.available ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    <PulseDot available={book.available} />
                    {book.copies}
                  </p>
                  <button
                    type="button"
                    onClick={() => openBook(book)}
                    className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-gradient-to-r hover:from-indigo-600 hover:to-purple-600"
                  >
                    View book
                    <ArrowForward sx={{ fontSize: 14 }} />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {!loadingBooks && !catalogError && featuredBooks.length === 0 && (
            <p className="rounded-3xl bg-white p-10 text-center text-slate-500 ring-1 ring-slate-100">
              No books have been added to the catalog yet.
            </p>
          )}

          {/* CTA */}
          <div className="relative mt-16 overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-950 via-indigo-900 to-purple-900 px-6 py-12 text-center text-white shadow-2xl sm:px-12 sm:py-14">
            <div
              aria-hidden
              className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-indigo-400/30 blur-3xl"
            />
            <div
              aria-hidden
              className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-purple-400/30 blur-3xl"
            />
            <div className="relative">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <AutoStories />
              </span>
              <h2 style={SERIF} className="mt-5 text-3xl font-bold sm:text-4xl">
                Ready to get reading?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-slate-300">
                Create an account to explore the library, keep track of your
                loans, and save books for later.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => navigate("/register")}
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-indigo-700 shadow-xl transition hover:-translate-y-0.5 hover:bg-indigo-50"
                >
                  Register for ShelfStack
                  <ArrowForward
                    fontSize="small"
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="rounded-full bg-white/10 px-7 py-3.5 font-bold text-white ring-1 ring-white/25 transition hover:bg-white/20"
                >
                  Sign in
                </button>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t border-slate-200">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <span className="flex items-center gap-2 font-semibold text-slate-700">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                <MenuBook sx={{ fontSize: 16 }} />
              </span>
              ShelfStack
            </span>
            <span>© 2026 ShelfStack Library. Made for curious readers.</span>
          </div>
        </footer>
      </div>
    </main>
  );
};

export default Home;
