const STORAGE_KEY = "shelfstack-demo-data-v1";

const today = () => new Date().toISOString().slice(0, 10);
const shiftDate = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const timestamp = () => new Date().toISOString();

const seededUsers = [
  { id: 1, email: "admin@gmail.com", fullName: "ShelfStack Admin", role: "ROLE_ADMIN" },
  { id: 2, email: "user1@gmail.com", fullName: "Alex Morgan", role: "ROLE_USER" },
  { id: 3, email: "user2@gmail.com", fullName: "Jordan Lee", role: "ROLE_USER" },
  { id: 4, email: "user3@gmail.com", fullName: "Sam Taylor", role: "ROLE_USER" },
  { id: 5, email: "user4@gmail.com", fullName: "Riley Chen", role: "ROLE_USER" },
  { id: 6, email: "user5@gmail.com", fullName: "Casey Patel", role: "ROLE_USER" },
].map((user) => ({ ...user, password: "123123", phone: "", blocked: false }));

const seededGenres = [
  { id: 1, name: "Fiction", code: "FIC" },
  { id: 2, name: "Literary Fiction", code: "LIT" },
  { id: 3, name: "Mystery", code: "MYS" },
  { id: 4, name: "Non-fiction", code: "NFI" },
  { id: 5, name: "Language", code: "LAN" },
  { id: 6, name: "Religion", code: "REL" },
];

const bookSeed = [
  ["Beauty Is a Wound", "Eka Kurniawan", 2, "A sweeping family saga set against Indonesia's turbulent history."],
  ["The Bug", "Ellen Ullman", 3, "A software team races to find a difficult bug before launch."],
  ["Graphis Poster Annual", "Graphis Press", 4, "A showcase of contemporary poster design and visual communication."],
  ["The Assault", "Harry Mulisch", 2, "A novel tracing the long shadow of a single wartime event."],
  ["Becoming a Woman Poet", "Eavan Boland", 4, "Essays on poetry, memory, identity, and a life in writing."],
  ["The Iceberg", "Tove Jansson", 2, "Collected stories about solitude, friendship, and the natural world."],
  ["Lexicon", "Max Barry", 1, "A fast-moving thriller about language and influence."],
  ["One Day in the Life of the English Language", "Frank L. Cioffi", 5, "An engaging exploration of how English is used."],
  ["The Removers", "Andrew Meredith", 2, "A reflective memoir about family, grief, and belonging."],
  ["Graveland", "Alan Glynn", 1, "A literary thriller about power, money, and consequence."],
  ["The Story of God", "Michael Lodahl", 6, "An introduction to the biblical story and Christian theology."],
  ["Mr. Peanut", "Adam Ross", 2, "A darkly comic novel about marriage and imagination."],
  ["Nothing If Not Critical", "Robert Hughes", 4, "Selected essays on art, artists, and the culture around them."],
];

const seededBooks = bookSeed.map(([title, author, genreId, description], index) => ({
  id: index + 1,
  isbn: `978000000${String(index + 1).padStart(4, "0")}`,
  title,
  author,
  genreId,
  genreName: seededGenres.find((genre) => genre.id === genreId)?.name,
  genreCode: seededGenres.find((genre) => genre.id === genreId)?.code,
  publisher: "ShelfStack Demo Library",
  publicationDate: `${2012 + (index % 12)}-01-01`,
  language: "English",
  pages: 180 + ((index * 37) % 320),
  description,
  totalCopies: 4 + (index % 5),
  availableCopies: index % 4 === 0 ? 0 : 2 + (index % 3),
  price: 1800 + index * 125,
  coverImageUrl: "",
  active: true,
  createdAt: new Date(Date.now() - index * 86400000).toISOString(),
}));

const seededPlans = [
  { id: 1, planCode: "STUDENT", name: "Student", description: "A simple plan to get started.", durationDays: 30, price: 0, currency: "EGP", maxBooksAllowed: 2, maxReservationsAllowed: 2, maxCopiesPerBook: 1, maxDaysPerBook: 14, displayOrder: 1, isActive: true, isFeatured: false },
  { id: 2, planCode: "READER", name: "Reader", description: "More room for your reading list.", durationDays: 30, price: 99, currency: "EGP", maxBooksAllowed: 4, maxReservationsAllowed: 4, maxCopiesPerBook: 2, maxDaysPerBook: 21, displayOrder: 2, isActive: true, isFeatured: true, badgeText: "Popular" },
  { id: 3, planCode: "SCHOLAR", name: "Scholar", description: "Our most flexible library membership.", durationDays: 30, price: 149, currency: "EGP", maxBooksAllowed: 8, maxReservationsAllowed: 8, maxCopiesPerBook: 3, maxDaysPerBook: 30, displayOrder: 3, isActive: true, isFeatured: false },
];

const makeLoan = (id, userId, bookId, status, dueDays) => {
  const book = seededBooks.find((item) => item.id === bookId);
  const user = seededUsers.find((item) => item.id === userId);
  return {
    id,
    userId,
    userName: user?.fullName,
    userEmail: user?.email,
    bookId,
    bookTitle: book?.title,
    bookIsbn: book?.isbn,
    bookAuthor: book?.author,
    bookCoverImage: "",
    type: "PHYSICAL",
    status,
    checkoutDate: shiftDate(-12),
    dueDate: shiftDate(dueDays),
    remainingDays: dueDays,
    returnDate: status === "RETURNED" ? shiftDate(-3) : null,
    renewalCount: 0,
    maxRenewals: 1,
    fineAmount: 0,
    finePaid: true,
    isOverdue: status === "OVERDUE",
    overdueDays: status === "OVERDUE" ? Math.abs(dueDays) : 0,
    createdAt: timestamp(),
    updatedAt: timestamp(),
  };
};

const makeReservation = (id, userId, bookId, status = "PENDING") => {
  const book = seededBooks.find((item) => item.id === bookId);
  const user = seededUsers.find((item) => item.id === userId);
  return {
    id,
    userId,
    userName: user?.fullName,
    userEmail: user?.email,
    bookId,
    bookTitle: book?.title,
    bookIsbn: book?.isbn,
    bookAuthor: book?.author,
    bookCoverImage: "",
    isBookAvailable: (book?.availableCopies ?? 0) > 0,
    availableCopies: book?.availableCopies ?? 0,
    quantity: 1,
    status,
    reservedAt: timestamp(),
    queuePosition: 1,
    notificationSent: false,
    isExpired: false,
    canBeCancelled: status === "PENDING",
    hoursUntilExpiry: 48,
    createdAt: timestamp(),
    updatedAt: timestamp(),
  };
};

const createInitialState = () => ({
  users: seededUsers.map((user) => ({ ...user })),
  genres: seededGenres.map((genre) => ({ ...genre })),
  books: seededBooks.map((book) => ({ ...book })),
  plans: seededPlans.map((plan) => ({ ...plan })),
  subscriptions: seededUsers
    .filter((user) => user.role === "ROLE_USER")
    .map((user, index) => {
      const plan = seededPlans[index === 0 ? 0 : index < 3 ? 1 : 2];
      return {
        id: index + 1,
        userId: user.id,
        userName: user.fullName,
        userEmail: user.email,
        planId: plan.id,
        planName: plan.name,
        planCode: plan.planCode,
        price: plan.price,
        currency: plan.currency,
        startDate: today(),
        endDate: shiftDate(30),
        isActive: true,
        isValid: true,
        isExpired: false,
        daysRemaining: 30,
        maxBookAllowed: plan.maxBooksAllowed,
        maxReservationsAllowed: plan.maxReservationsAllowed,
        maxDaysPerBook: plan.maxDaysPerBook,
        maxCopiesPerBook: plan.maxCopiesPerBook,
        autoRenew: false,
      };
    }),
  loans: [
    makeLoan(1, 2, 7, "CHECKED_OUT", 9),
    makeLoan(2, 2, 4, "RETURNED", -3),
    makeLoan(3, 3, 2, "OVERDUE", -4),
    makeLoan(4, 4, 11, "CHECKED_OUT", 13),
    makeLoan(5, 5, 6, "RETURNED", -10),
  ],
  reservations: [
    makeReservation(1, 2, 9),
    makeReservation(2, 3, 1),
    makeReservation(3, 6, 8),
  ],
  fines: [
    {
      id: 1,
      bookLoanId: 3,
      bookTitle: seededBooks[1].title,
      bookId: 2,
      bookAuthor: seededBooks[1].author,
      userId: 3,
      userName: seededUsers[2].fullName,
      userEmail: seededUsers[2].email,
      type: "OVERDUE",
      amount: 250,
      amountPaid: 0,
      amountOutstanding: 250,
      status: "PENDING",
      dueDate: shiftDate(-4),
      createdAt: timestamp(),
      reason: "Book returned after its due date.",
    },
  ],
  wishlists: [
    { id: 1, userId: 2, bookId: 10, createdAt: timestamp() },
    { id: 2, userId: 2, bookId: 12, createdAt: timestamp() },
    { id: 3, userId: 3, bookId: 5, createdAt: timestamp() },
  ],
  reviews: [],
  nextIds: { user: 7, book: 14, genre: 7, loan: 6, reservation: 4, fine: 2, wishlist: 4, subscription: 6, review: 1 },
});

const readState = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    const initial = createInitialState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(stored);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error("Saved demo data is invalid. Use Reset to restore the demo.");
  }
};

const saveState = (state) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const resetDemoData = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem("shelfstack-token");
  localStorage.removeItem("shelfstack-user");
  window.location.reload();
};

const currentUser = (state) => {
  try {
    const sessionUser = JSON.parse(localStorage.getItem("shelfstack-user") || "null");
    return state.users.find((user) => user.id === sessionUser?.id) || null;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error("Saved demo session is invalid. Sign in again to continue.");
  }
};

const requestBody = (options) => {
  if (!options?.body) return {};
  if (typeof options.body === "string") {
    try {
      return JSON.parse(options.body);
    } catch {
      throw new Error("The demo request contains invalid JSON.");
    }
  }
  return options.body;
};

const pageResult = (items, source) => {
  const page = Math.max(
    0,
    Number(source instanceof URL ? source.searchParams.get("page") || 0 : source.page || 0),
  );
  const size = Math.max(
    1,
    Number(source instanceof URL ? source.searchParams.get("size") || 20 : source.size || 20),
  );
  const start = page * size;
  return {
    content: items.slice(start, start + size),
    totalElements: items.length,
    totalPages: Math.ceil(items.length / size),
    number: page,
    size,
  };
};

const getBook = (state, id) => state.books.find((book) => book.id === Number(id));
const bookWithUserFlags = (state, book, user) => ({
  ...book,
  alreadyHaveLoan: state.loans.some((loan) => loan.userId === user?.id && loan.bookId === book.id && ["CHECKED_OUT", "OVERDUE"].includes(loan.status)),
  alreadyHaveReservation: state.reservations.some((reservation) => reservation.userId === user?.id && reservation.bookId === book.id && ["PENDING", "AVAILABLE"].includes(reservation.status)),
});
const pageBooks = (state, url, includeArchived = false) => {
  let books = state.books.filter((book) => includeArchived || book.active !== false);
  const active = url.searchParams.get("active");
  if (includeArchived && active !== null) {
    books = books.filter((book) => book.active === (active === "true"));
  }
  const term = url.searchParams.get("searchTerm")?.trim().toLowerCase();
  const genreId = url.searchParams.get("genreId");
  if (term) books = books.filter((book) => `${book.title} ${book.author} ${book.isbn}`.toLowerCase().includes(term));
  if (genreId) books = books.filter((book) => book.genreId === Number(genreId));
  if (url.searchParams.get("availableOnly") === "true") books = books.filter((book) => book.availableCopies > 0);
  if (url.searchParams.get("checkedOutOnly") === "true") books = books.filter((book) => book.availableCopies === 0);
  const sortBy = url.searchParams.get("sortBy");
  const direction = url.searchParams.get("sortDirection")?.toUpperCase() === "DESC" ? -1 : 1;
  if (sortBy === "title") books.sort((a, b) => a.title.localeCompare(b.title) * direction);
  if (sortBy === "createdAt") books.sort((a, b) => (a.id - b.id) * direction);
  return pageResult(books, url);
};

const loanMatches = (loan, body) => {
  const statuses = body.statuses || [];
  const status = body.status || body.loanStatus;
  if (statuses.length && !statuses.includes(loan.status)) return false;
  if (status && loan.status !== status) return false;
  const text = String(body.searchTerm || body.query || "").toLowerCase();
  return !text || `${loan.bookTitle} ${loan.userName} ${loan.userEmail}`.toLowerCase().includes(text);
};

const filteredReservations = (state, body) => {
  const statuses = body.statuses || [];
  const status = body.status || body.reservationStatus;
  const text = String(body.searchTerm || body.query || "").toLowerCase();
  return state.reservations.filter((reservation) => {
    if (statuses.length && !statuses.includes(reservation.status)) return false;
    if (status && reservation.status !== status) return false;
    return !text || `${reservation.bookTitle} ${reservation.userName} ${reservation.userEmail}`.toLowerCase().includes(text);
  });
};

const ensureDemoUser = (state, user) => {
  if (!user) throw new Error("Please sign in to use this demo feature.");
  return user;
};

const ensureDemoAdmin = (state, user) => {
  ensureDemoUser(state, user);
  if (user.role !== "ROLE_ADMIN") {
    throw new Error("This demo action is only available to the administrator.");
  }
  return user;
};

const authUser = (user) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  phone: user.phone,
  profileImage: user.profileImage || "",
  role: user.role,
});

const success = (message) => ({ success: true, message });

export const demoApiRequest = async (path, options = {}) => {
  const state = readState();
  const url = new URL(path, window.location.origin);
  const method = (options.method || "GET").toUpperCase();
  const route = url.pathname;
  const body = requestBody(options);
  const user = currentUser(state);

  if (route === "/auth/login" && method === "POST") {
    const account = state.users.find((item) => item.email.toLowerCase() === String(body.email || "").toLowerCase());
    if (!account || account.password !== body.password || account.blocked) {
      throw new Error("Invalid demo email or password.");
    }
    return { jwt: `demo-${account.id}-${Date.now()}`, user: authUser(account) };
  }

  if (route === "/auth/signup" && method === "POST") {
    if (state.users.some((item) => item.email.toLowerCase() === String(body.email || "").toLowerCase())) {
      throw new Error("An account with this email already exists.");
    }
    const account = {
      id: state.nextIds.user++,
      email: String(body.email || "").toLowerCase(),
      fullName: body.fullName || "New Reader",
      phone: body.phone || "",
      profileImage: body.profileImage || "",
      role: "ROLE_USER",
      password: body.password || "",
      blocked: false,
    };
    state.users.push(account);
    state.subscriptions.push({
      id: state.nextIds.subscription++,
      userId: account.id,
      userName: account.fullName,
      userEmail: account.email,
      planId: 1,
      planName: "Student",
      planCode: "STUDENT",
      price: 0,
      currency: "EGP",
      startDate: today(),
      endDate: shiftDate(30),
      isActive: true,
      isValid: true,
      isExpired: false,
      daysRemaining: 30,
      maxBookAllowed: 2,
      maxReservationsAllowed: 2,
      maxDaysPerBook: 14,
      maxCopiesPerBook: 1,
    });
    saveState(state);
    return { jwt: `demo-${account.id}-${Date.now()}`, user: authUser(account) };
  }

  if (route === "/auth/forgot-password" || route === "/auth/reset-password") {
    return success("Demo mode: password email services are not connected.");
  }

  if (route === "/api/genres" && method === "GET") return state.genres;
  if (route === "/api/genres/top-level" && method === "GET") return state.genres.filter((genre) => !genre.parentId);
  if (route === "/api/genres/count" && method === "GET") return state.genres.length;
  if (route === "/api/genres/create" && method === "POST") {
    ensureDemoAdmin(state, user);
    const genre = { id: state.nextIds.genre++, name: body.name || "New genre", code: body.code || "NEW" };
    state.genres.push(genre);
    saveState(state);
    return genre;
  }

  if (route === "/api/books" && method === "GET") return pageBooks(state, url);
  if (route === "/api/admin/books" && method === "GET") {
    ensureDemoAdmin(state, user);
    return pageBooks(state, url, true);
  }
  if (route === "/api/books/stats" && method === "GET") {
    return {
      totalBooks: state.books.length,
      totalActiveBooks: state.books.filter((book) => book.active !== false).length,
      totalAvailableBooks: state.books.filter((book) => book.availableCopies > 0 && book.active !== false).length,
      activeBooks: state.books.filter((book) => book.active !== false).length,
      inactiveBooks: state.books.filter((book) => book.active === false).length,
      totalCopies: state.books.reduce((sum, book) => sum + book.totalCopies, 0),
      availableCopies: state.books.reduce((sum, book) => sum + book.availableCopies, 0),
      borrowedCopies: state.books.reduce((sum, book) => sum + book.totalCopies - book.availableCopies, 0),
    };
  }
  const bookIdMatch = route.match(/^\/api\/books\/(\d+)$/);
  if (bookIdMatch && method === "GET") {
    const book = getBook(state, bookIdMatch[1]);
    if (!book) throw new Error("Book not found.");
    return bookWithUserFlags(state, book, user);
  }
  if (route === "/api/books/search" && method === "POST") return pageBooks(state, url);
  if ((route === "/api/admin/books" || route === "/api/books/bulk") && method === "POST") {
    ensureDemoAdmin(state, user);
    const records = Array.isArray(body) ? body : [body];
    const added = records.map((record) => {
      const genre = state.genres.find((item) => item.id === Number(record.genreId)) || state.genres[0];
      const book = { ...record, id: state.nextIds.book++, active: true, genreName: genre.name, genreCode: genre.code, createdAt: timestamp(), availableCopies: Number(record.availableCopies ?? record.totalCopies ?? 0), totalCopies: Number(record.totalCopies ?? 0) };
      state.books.push(book);
      return book;
    });
    saveState(state);
    return Array.isArray(body) ? added : added[0];
  }
  const bookMutationMatch = route.match(/^\/api\/books\/(\d+)(\/permanent)?$/);
  if (bookMutationMatch && method === "PUT") {
    ensureDemoAdmin(state, user);
    const index = state.books.findIndex((item) => item.id === Number(bookMutationMatch[1]));
    if (index < 0) throw new Error("Book not found.");
    state.books[index] = { ...state.books[index], ...body, id: Number(bookMutationMatch[1]) };
    saveState(state);
    return state.books[index];
  }
  if (bookMutationMatch && method === "DELETE") {
    ensureDemoAdmin(state, user);
    const index = state.books.findIndex((item) => item.id === Number(bookMutationMatch[1]));
    if (index < 0) throw new Error("Book not found.");
    if (bookMutationMatch[2]) state.books.splice(index, 1);
    else state.books[index].active = false;
    saveState(state);
    return success("Book updated.");
  }

  const genreMatch = route.match(/^\/api\/genres\/(\d+)(\/hard)?$/);
  if (genreMatch && method === "GET") return state.genres.find((item) => item.id === Number(genreMatch[1])) || null;
  if (genreMatch && method === "PUT") {
    ensureDemoAdmin(state, user);
    const genre = state.genres.find((item) => item.id === Number(genreMatch[1]));
    if (!genre) throw new Error("Genre not found.");
    Object.assign(genre, body);
    saveState(state);
    return genre;
  }
  if (genreMatch && method === "DELETE") {
    ensureDemoAdmin(state, user);
    state.genres = state.genres.filter((item) => item.id !== Number(genreMatch[1]));
    saveState(state);
    return success("Genre deleted.");
  }
  const genreBooksMatch = route.match(/^\/api\/genres\/(\d+)\/book-count$/);
  if (genreBooksMatch) return state.books.filter((book) => book.genreId === Number(genreBooksMatch[1])).length;

  if (route === "/api/reviews" && method === "POST") {
    ensureDemoUser(state, user);
    const review = { id: state.nextIds.review++, userId: user.id, username: user.fullName, createdAt: timestamp(), ...body };
    state.reviews.push(review);
    saveState(state);
    return review;
  }
  const reviewBookMatch = route.match(/^\/api\/reviews\/book\/(\d+)$/);
  if (reviewBookMatch && method === "GET") return state.reviews.filter((review) => review.bookId === Number(reviewBookMatch[1]));

  if (route === "/api/users/profile" && method === "GET") {
    ensureDemoUser(state, user);
    return authUser(user);
  }
  if (route === "/api/users/profile" && method === "PUT") {
    ensureDemoUser(state, user);
    Object.assign(user, body);
    saveState(state);
    return authUser(user);
  }
  if (route === "/api/users/list" && method === "GET") {
    ensureDemoAdmin(state, user);
    return state.users.map((account) => ({
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      phone: account.phone,
      profileImage: account.profileImage || "",
      role: account.role,
      blocked: account.blocked,
    }));
  }
  const userMatch = route.match(/^\/api\/users\/(\d+)(\/block)?$/);
  if (userMatch && userMatch[2] && method === "PATCH") {
    ensureDemoAdmin(state, user);
    const selected = state.users.find((item) => item.id === Number(userMatch[1]));
    if (!selected) throw new Error("User not found.");
    selected.blocked = url.searchParams.get("blocked") === "true";
    saveState(state);
    return selected;
  }
  if (userMatch && !userMatch[2] && method === "DELETE") {
    ensureDemoAdmin(state, user);
    const selected = state.users.find((item) => item.id === Number(userMatch[1]));
    if (!selected) throw new Error("User not found.");
    const deletedLoans = state.loans.filter((item) => item.userId === selected.id).length;
    const deletedReservations = state.reservations.filter((item) => item.userId === selected.id).length;
    state.users = state.users.filter((item) => item.id !== selected.id);
    state.loans = state.loans.filter((item) => item.userId !== selected.id);
    state.reservations = state.reservations.filter((item) => item.userId !== selected.id);
    state.fines = state.fines.filter((item) => item.userId !== selected.id);
    state.subscriptions = state.subscriptions.filter((item) => item.userId !== selected.id);
    state.wishlists = state.wishlists.filter((item) => item.userId !== selected.id);
    saveState(state);
    return { email: selected.email, deletedLoans, deletedReservations };
  }

  if (route === "/api/wishlist/my-wishlist" && method === "GET") {
    ensureDemoUser(state, user);
    const items = state.wishlists.filter((item) => item.userId === user.id).map((item) => ({ ...item, book: getBook(state, item.bookId) })).filter((item) => item.book);
    return pageResult(items, url);
  }
  const wishlistMatch = route.match(/^\/api\/wishlist\/(add|remove)\/(\d+)$/);
  if (wishlistMatch) {
    ensureDemoUser(state, user);
    const bookId = Number(wishlistMatch[2]);
    if (wishlistMatch[1] === "add" && method === "POST") {
      if (!state.wishlists.some((item) => item.userId === user.id && item.bookId === bookId)) {
        state.wishlists.push({ id: state.nextIds.wishlist++, userId: user.id, bookId, createdAt: timestamp() });
      }
    } else {
      state.wishlists = state.wishlists.filter((item) => !(item.userId === user.id && item.bookId === bookId));
    }
    saveState(state);
    return success("Wishlist updated.");
  }

  if (route === "/api/book-loans/my" && method === "GET") {
    ensureDemoUser(state, user);
    let loans = state.loans.filter((loan) => loan.userId === user.id);
    const status = url.searchParams.get("status");
    if (status) loans = loans.filter((loan) => loan.status === status);
    return pageResult(loans, url);
  }
  if (route === "/api/book-loans/search" && method === "POST") {
    ensureDemoAdmin(state, user);
    const loans = state.loans.filter((loan) => loanMatches(loan, body));
    return pageResult(loans, body);
  }
  if (route === "/api/book-loans/admin/update-overdue" && method === "POST") {
    ensureDemoAdmin(state, user);
    return success("Demo loans refreshed.");
  }
  if (route === "/api/book-loans/checkout" && method === "POST") {
    ensureDemoUser(state, user);
    const book = getBook(state, body.bookId);
    if (!book || book.availableCopies < 1) throw new Error("No copies are currently available.");
    const loan = makeLoan(state.nextIds.loan++, user.id, book.id, "CHECKED_OUT", 14);
    loan.checkoutDate = today();
    state.loans.unshift(loan);
    book.availableCopies -= 1;
    saveState(state);
    return loan;
  }
  if (route === "/api/book-loans/checkin" && method === "POST") {
    ensureDemoAdmin(state, user);
    const loan = state.loans.find((item) => item.id === Number(body.bookLoanId));
    if (!loan) throw new Error("Loan not found.");
    loan.status = body.condition === "LOST" ? "LOST" : "RETURNED";
    loan.returnDate = today();
    const book = getBook(state, loan.bookId);
    if (book && body.condition !== "LOST") book.availableCopies += 1;
    if (Number(body.fineAmount) > 0) {
      state.fines.push({ id: state.nextIds.fine++, bookLoanId: loan.id, bookTitle: loan.bookTitle, bookId: loan.bookId, bookAuthor: loan.bookAuthor, userId: loan.userId, userName: loan.userName, userEmail: loan.userEmail, type: body.condition || "DAMAGE", amount: Number(body.fineAmount), amountPaid: 0, amountOutstanding: Number(body.fineAmount), status: "PENDING", dueDate: today(), createdAt: timestamp(), reason: "Demo condition fine." });
    }
    saveState(state);
    return loan;
  }
  if (route === "/api/book-loans/renew" && method === "POST") {
    ensureDemoAdmin(state, user);
    const loan = state.loans.find((item) => item.id === Number(body.bookLoanId));
    if (!loan) throw new Error("Loan not found.");
    loan.dueDate = shiftDate(14);
    loan.remainingDays = 14;
    loan.renewalCount = (loan.renewalCount || 0) + 1;
    saveState(state);
    return loan;
  }

  if (route === "/api/reservations/my" && method === "GET") {
    ensureDemoUser(state, user);
    let reservations = state.reservations.filter((item) => item.userId === user.id);
    if (url.searchParams.get("activeOnly") === "true") {
      reservations = reservations.filter((item) => ["PENDING", "AVAILABLE"].includes(item.status));
    }
    return pageResult(reservations, url);
  }
  if (route === "/api/reservations/admin/search" && method === "POST") {
    ensureDemoAdmin(state, user);
    return pageResult(filteredReservations(state, body), body);
  }
  if (route === "/api/reservations" && method === "POST") {
    ensureDemoUser(state, user);
    const book = getBook(state, body.bookId);
    if (!book) throw new Error("Book not found.");
    const reservation = makeReservation(state.nextIds.reservation++, user.id, book.id);
    reservation.quantity = Number(body.quantity) || 1;
    state.reservations.unshift(reservation);
    saveState(state);
    return reservation;
  }
  const reservationMatch = route.match(/^\/api\/reservations\/(\d+)(?:\/(fulfill|pickup))?$/);
  if (reservationMatch && method === "DELETE") {
    ensureDemoUser(state, user);
    const reservation = state.reservations.find((item) => item.id === Number(reservationMatch[1]));
    if (!reservation) throw new Error("Reservation not found.");
    if (reservation.userId !== user.id && user.role !== "ROLE_ADMIN") {
      throw new Error("You can only cancel your own reservation.");
    }
    if (!["PENDING", "AVAILABLE"].includes(reservation.status)) {
      throw new Error("This reservation can no longer be cancelled.");
    }
    state.reservations = state.reservations.filter((item) => item.id !== reservation.id);
    saveState(state);
    return success("Reservation cancelled.");
  }
  if (reservationMatch && method === "POST") {
    ensureDemoAdmin(state, user);
    const reservation = state.reservations.find((item) => item.id === Number(reservationMatch[1]));
    if (!reservation) throw new Error("Reservation not found.");
    reservation.status = reservationMatch[2] === "pickup" ? "FULFILLED" : "AVAILABLE";
    reservation.updatedAt = timestamp();
    if (reservation.status === "FULFILLED") {
      const book = getBook(state, reservation.bookId);
      if (!book || book.availableCopies < reservation.quantity) {
        throw new Error("Not enough copies are available to complete this pickup.");
      }
      book.availableCopies -= reservation.quantity;
      const loan = makeLoan(state.nextIds.loan++, reservation.userId, reservation.bookId, "CHECKED_OUT", 14);
      loan.checkoutDate = today();
      state.loans.unshift(loan);
    }
    saveState(state);
    return reservation;
  }

  if (route === "/api/fines/my" && method === "GET") {
    ensureDemoUser(state, user);
    return state.fines.filter((fine) => fine.userId === user.id);
  }
  if (route === "/api/fines/admin/overdue" && method === "GET") {
    ensureDemoAdmin(state, user);
    return state.fines.filter((fine) => fine.status === "PENDING");
  }
  if (route === "/api/fines" && method === "GET") {
    ensureDemoAdmin(state, user);
    return pageResult(state.fines, url);
  }
  const finePayMatch = route.match(/^\/api\/fines\/(\d+)\/pay$/);
  if (finePayMatch && method === "POST") {
    ensureDemoUser(state, user);
    const fine = state.fines.find((item) => item.id === Number(finePayMatch[1]));
    if (!fine) throw new Error("Fine not found.");
    if (fine.userId !== user.id) throw new Error("You can only pay your own fines.");
    fine.status = "PAID";
    fine.amountPaid = fine.amount;
    fine.amountOutstanding = 0;
    fine.paidAt = timestamp();
    saveState(state);
    return fine;
  }
  if (route === "/api/fines" && method === "POST") {
    ensureDemoAdmin(state, user);
    const fine = { id: state.nextIds.fine++, ...body, amountPaid: 0, amountOutstanding: body.amount, status: "PENDING", createdAt: timestamp() };
    state.fines.push(fine);
    saveState(state);
    return fine;
  }
  if (route === "/api/fines/waive" && method === "POST") {
    ensureDemoAdmin(state, user);
    const fine = state.fines.find((item) => item.id === Number(body.fineId || body.id));
    if (!fine) throw new Error("Fine not found.");
    fine.status = "WAIVED";
    fine.amountOutstanding = 0;
    saveState(state);
    return fine;
  }

  if (route === "/api/subscription-plans" && method === "GET") return state.plans;
  if (route === "/api/subscriptions/user/active" && method === "GET") {
    ensureDemoUser(state, user);
    const active = state.subscriptions.find((item) => item.userId === user.id && item.isActive);
    if (!active) throw new Error("No active subscription found.");
    return active;
  }
  if (route === "/api/subscriptions/subscribe" && method === "POST") {
    ensureDemoUser(state, user);
    const plan = state.plans.find((item) => item.id === Number(body.planId));
    if (!plan) throw new Error("Subscription plan not found.");
    state.subscriptions = state.subscriptions.filter((item) => item.userId !== user.id);
    const subscription = {
      id: state.nextIds.subscription++,
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      planId: plan.id,
      planName: plan.name,
      planCode: plan.planCode,
      price: plan.price,
      currency: plan.currency,
      startDate: today(),
      endDate: shiftDate(plan.durationDays),
      isActive: true,
      isValid: true,
      isExpired: false,
      daysRemaining: plan.durationDays,
      maxBookAllowed: plan.maxBooksAllowed,
      maxReservationsAllowed: plan.maxReservationsAllowed,
      maxDaysPerBook: plan.maxDaysPerBook,
      maxCopiesPerBook: plan.maxCopiesPerBook,
    };
    state.subscriptions.push(subscription);
    saveState(state);
    return { success: true, message: `Demo membership set to ${plan.name}. No payment was collected.` };
  }
  if (route === "/api/subscriptions/admin" && method === "GET") {
    ensureDemoAdmin(state, user);
    return state.subscriptions;
  }
  if (route === "/api/subscriptions/admin/deactivate-expired" && method === "GET") {
    ensureDemoAdmin(state, user);
    return success("No expired demo memberships.");
  }
  if (route === "/api/subscriptions/activate" && method === "POST") {
    ensureDemoAdmin(state, user);
    return success("Demo subscription activated.");
  }
  const subscriptionCancelMatch = route.match(/^\/api\/subscriptions\/cancel\/(\d+)$/);
  if (subscriptionCancelMatch && method === "POST") {
    ensureDemoUser(state, user);
    const subscription = state.subscriptions.find((item) => item.id === Number(subscriptionCancelMatch[1]));
    if (!subscription) throw new Error("Subscription not found.");
    if (subscription.userId !== user.id && user.role !== "ROLE_ADMIN") {
      throw new Error("You can only cancel your own subscription.");
    }
    subscription.isActive = false;
    saveState(state);
    return subscription;
  }

  if (route === "/api/payments/verify" && method === "POST") return success("Demo payment verified; no real charge was made.");
  if (route === "/api/payments" && method === "GET") return pageResult([], url);
  if (route === "/" && method === "GET") return "Welcome to ShelfStack demo";

  throw new Error(`Demo mode does not support ${method} ${route} yet.`);
};
