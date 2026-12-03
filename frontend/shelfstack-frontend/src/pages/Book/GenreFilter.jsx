import React from "react";

const Chip = ({ active, onClick, children }) => (
  <button
    type="button"
    role="radio"
    aria-checked={active}
    onClick={onClick}
    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-bold ring-1 transition duration-200 ${
      active
        ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white ring-transparent shadow-lg shadow-indigo-200"
        : "bg-white text-slate-600 ring-slate-200 hover:-translate-y-0.5 hover:text-indigo-700 hover:ring-indigo-300"
    }`}
  >
    {children}
  </button>
);

const GenreFilter = ({ genres, selectedGenreId, onGenreSelect }) => (
  <div
    role="radiogroup"
    aria-label="Filter books by genre"
    className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden max-sm:[mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-28px),transparent)]"
  >
    <Chip active={selectedGenreId === null} onClick={() => onGenreSelect(null)}>
      All genres
    </Chip>
    {genres.map((genre) => (
      <Chip
        key={genre.id}
        active={selectedGenreId === genre.id}
        onClick={() => onGenreSelect(genre.id)}
      >
        {genre.name}
      </Chip>
    ))}
  </div>
);

export default GenreFilter;
