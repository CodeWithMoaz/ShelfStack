const coverTitles = [
  "Beauty Is a Wound",
  "The Bug",
  "Graphis Poster Annual",
  "The Assault",
  "Becoming a Woman Poet",
  "The Iceberg",
  "Lexicon",
  "One Day in the Life of the English Language",
  "The Removers",
  "Graveland",
  "The Story of God",
  "Mr. Peanut",
  "Nothing If Not Critical",
];

const palettes = [
  ["#145b55", "#e7b77c"],
  ["#1a1c24", "#f0d58b"],
  ["#113f5c", "#e8a12c"],
  ["#8b421e", "#f3d9a1"],
  ["#73484c", "#f1d8c0"],
  ["#286e70", "#c5e1d8"],
  ["#24213d", "#e3d323"],
  ["#3c4548", "#e2d9c8"],
  ["#d9d3c7", "#433f3a"],
  ["#202a33", "#c3d0d5"],
  ["#11191d", "#d4c8ae"],
  ["#302b28", "#dbb878"],
  ["#a9997c", "#31302c"],
];

const escapeXml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  })[character]);

const createCover = (title, background, accent, index) => {
  const safeTitle = escapeXml(title);
  const coverSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background}"/><stop offset="1" stop-color="${accent}"/></linearGradient></defs><rect width="360" height="540" fill="url(#g)"/><circle cx="${75 + (index * 23) % 210}" cy="${130 + (index * 31) % 200}" r="${62 + (index % 4) * 13}" fill="${accent}" opacity=".28"/><path d="M0 ${380 - (index % 3) * 30}L360 ${150 + (index % 4) * 25}V540H0Z" fill="${background}" opacity=".42"/><path d="M32 36h296M32 504h296" stroke="${accent}" stroke-opacity=".6"/><text x="34" y="78" fill="${accent}" font-family="Georgia,serif" font-size="12" letter-spacing="3">SHELFSTACK / DEMO</text><foreignObject x="34" y="258" width="292" height="180"><div xmlns="http://www.w3.org/1999/xhtml" style="color:#fff;font-family:Georgia,serif;font-size:34px;font-weight:700;line-height:1.08;text-shadow:0 2px 12px #0008">${safeTitle}</div></foreignObject><text x="34" y="472" fill="#ffffffd9" font-family="Arial,sans-serif" font-size="13" letter-spacing="2">A SAMPLE CATALOG COVER</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(coverSvg)}`;
};

export const bookCovers = coverTitles.map((title, index) =>
  createCover(title, palettes[index][0], palettes[index][1], index),
);

export const getBookCover = (bookId = 1, title) => {
  const index = Math.abs(Number(bookId) - 1) % bookCovers.length;
  return Number.isFinite(index)
    ? createCover(title || coverTitles[index], ...palettes[index], index)
    : createCover(title || coverTitles[0], ...palettes[0], 0);
};
