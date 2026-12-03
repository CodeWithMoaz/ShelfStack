import React from "react";

/* Shared building blocks for the dashboard (matches Home / BookDetails). */

// Optional: add Playfair Display from Google Fonts in index.html.
export const SERIF = {
  fontFamily: '"Playfair Display", "Iowan Old Style", Georgia, serif',
};

export const PAGE_EDGES = {
  background:
    "repeating-linear-gradient(to bottom, #f8f5ee 0px, #f8f5ee 1px, #ddd5c4 1px, #ddd5c4 2px)",
};

/* ---------------- Dates & numbers ---------------- */

export const parseDate = (value) => {
  if (!value) return null;
  const text = String(value);
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(text) ? `${text}T00:00:00` : text,
  );
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDate = (value) => {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
};

export const clampPercent = (number) => Math.max(0, Math.min(100, number));

/** Animates a number from 0 to `target` (skipped for reduced-motion users). */
export const useCountUp = (target, duration = 900) => {
  const [value, setValue] = React.useState(0);

  React.useEffect(() => {
    const end = Number(target) || 0;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || end === 0) {
      setValue(end);
      return undefined;
    }

    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(end * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
};

/* ---------------- Small UI pieces ---------------- */

const PILL_TONES = {
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  purple: "bg-purple-50 text-purple-700 ring-purple-100",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  rose: "bg-rose-50 text-rose-700 ring-rose-100",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const Pill = ({
  tone = "indigo",
  icon,
  plain = false,
  className = "",
  children,
}) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 ring-1 ${
      plain
        ? "text-xs font-semibold"
        : "text-[11px] font-bold uppercase tracking-wider"
    } ${PILL_TONES[tone] || PILL_TONES.slate} ${className}`}
  >
    {icon}
    {children}
  </span>
);

const BUTTON_STYLES = {
  primary:
    "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-purple-200",
  dark: "bg-slate-900 text-white hover:bg-gradient-to-r hover:from-indigo-600 hover:to-purple-600",
  outline: "bg-white text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50",
};

export const ActionButton = ({
  variant = "outline",
  icon,
  className = "",
  children,
  ...rest
}) => (
  <button
    type="button"
    className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${BUTTON_STYLES[variant]} ${className}`}
    {...rest}
  >
    {children}
    {icon}
  </button>
);

export const SectionHeader = ({ eyebrow, title, subtitle, action }) => (
  <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
          {eyebrow}
        </p>
      )}
      <h3
        style={SERIF}
        className="mt-1 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl"
      >
        {title}
      </h3>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const EmptyState = ({ icon, title, text, action }) => (
  <div className="relative overflow-hidden rounded-3xl border border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/60 px-5 py-12 text-center sm:py-16">
    <div
      aria-hidden
      className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-indigo-200/40 blur-3xl"
    />
    <div
      aria-hidden
      className="absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-purple-200/40 blur-3xl"
    />
    <div className="relative">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-200">
        {icon}
      </span>
      <h4 style={SERIF} className="mt-5 text-xl font-bold text-slate-900">
        {title}
      </h4>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {text}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  </div>
);

export const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-xl bg-slate-200/80 ${className}`} />
);

export const PulseDot = ({ color = "emerald" }) => (
  <span className="relative flex h-2 w-2">
    <span
      className={`absolute inline-flex h-full w-full rounded-full opacity-75 motion-safe:animate-ping ${
        color === "emerald" ? "bg-emerald-400" : "bg-amber-400"
      }`}
    />
    <span
      className={`relative inline-flex h-2 w-2 rounded-full ${
        color === "emerald" ? "bg-emerald-500" : "bg-amber-500"
      }`}
    />
  </span>
);

/**
 * A cover rendered as a physical book (spine, page edges, hover gloss).
 * Give it a width via className; height follows the 2:3 ratio.
 * Wrap in an element with the `group` class for the hover gloss.
 */
export const BookCover = ({ src, alt, className = "" }) => (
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
