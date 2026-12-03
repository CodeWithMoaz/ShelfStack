import React from "react";

/* ------------------------------------------------------------------ */
/* Shared building blocks that carry the Home.jsx look to every page.  */
/* ------------------------------------------------------------------ */

// Optional: add Playfair Display from Google Fonts in index.html.
export const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

/** A cover rendered as a physical book: spine shading, page edges, gloss. */
export const BookCover = ({ src, alt, className = "", onError }) => (
  <div className={`relative aspect-[2/3] ${className}`}>
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={onError}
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

export const PulseDot = ({ available }) => (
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

/** Dark ambient background (optionally tinted by a book cover). */
const Backdrop = ({ image }) => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-x-0 top-0 h-[110dvh] overflow-hidden"
  >
    {image && (
      <img
        src={image}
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
);

export const PageShell = ({ image, children }) => (
  <main className="relative min-h-[100dvh] overflow-x-hidden bg-slate-950 text-slate-900">
    <Backdrop image={image} />
    {children}
  </main>
);

/** Dark hero: badge, serif headline, copy, actions, and an optional aside. */
export const PageHero = ({
  badge,
  badgeIcon,
  title,
  accent,
  subtitle,
  actions,
  aside,
}) => (
  <section
    className={`relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-24 ${
      aside ? "lg:grid-cols-[1.1fr_1fr] lg:gap-8" : ""
    }`}
  >
    <div className="text-center text-white lg:text-left">
      {badge && (
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-100 ring-1 ring-white/20 backdrop-blur sm:text-sm sm:normal-case sm:tracking-normal">
          {badgeIcon}
          {badge}
        </span>
      )}
      <h1
        style={SERIF}
        className="mx-auto mt-6 max-w-2xl text-[clamp(2.25rem,6vw,4rem)] font-bold leading-[1.05] tracking-tight lg:mx-0"
      >
        {title}
        {accent && (
          <span className="block bg-gradient-to-r from-indigo-200 via-purple-200 to-amber-100 bg-clip-text italic text-transparent">
            {accent}
          </span>
        )}
      </h1>
      {subtitle && (
        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8 lg:mx-0">
          {subtitle}
        </p>
      )}
      {actions && (
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
          {actions}
        </div>
      )}
    </div>
    {aside && (
      <div className="relative mx-auto w-full max-w-md sm:max-w-lg">
        {aside}
      </div>
    )}
  </section>
);

/** Frosted glass card used inside heroes. */
export const GlassCard = ({ className = "", children }) => (
  <div
    className={`relative rounded-2xl bg-white/10 p-5 text-white shadow-2xl ring-1 ring-white/20 backdrop-blur-xl ${className}`}
  >
    {children}
  </div>
);

/** The light "paper sheet" that holds the rest of each page. */
export const PaperSheet = ({ children }) => (
  <div className="relative z-10 min-h-[50dvh] rounded-t-[2.5rem] bg-slate-50 shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.5)]">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {children}
    </div>
  </div>
);

export const SectionHeading = ({ eyebrow, title, text }) => (
  <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div>
      {eyebrow && (
        <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
          {eyebrow}
        </p>
      )}
      <h2
        style={SERIF}
        className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl"
      >
        {title}
      </h2>
    </div>
    {text && <p className="max-w-md text-slate-500">{text}</p>}
  </div>
);

/** Small stat tile for the paper sheet. */
export const StatTile = ({ label, value, sub, icon, tone }) => (
  <div className="group flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-5">
    <span
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110`}
    >
      {icon}
    </span>
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-500 sm:text-sm">{label}</p>
      <p className="truncate text-xl font-extrabold leading-tight text-slate-900 sm:text-2xl">
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 text-xs font-medium text-slate-500">{sub}</p>
      )}
    </div>
  </div>
);

export const PRIMARY_GRADIENT = "from-indigo-500 to-purple-600";
