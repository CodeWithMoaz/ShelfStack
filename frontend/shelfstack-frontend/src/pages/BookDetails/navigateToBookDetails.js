export const navigateToBookDetails = (navigate, book) => {
  const bookId = book.id ?? book.bookId;
  const title = book.title ?? book.bookTitle ?? "Book details";
  const author = book.author ?? book.bookAuthor ?? "";
  const search = new URLSearchParams({ title, author });

  navigate(`/books/${bookId}?${search.toString()}`, { state: { book } });
};
