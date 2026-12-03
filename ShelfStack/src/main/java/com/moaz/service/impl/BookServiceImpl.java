package com.moaz.service.impl;

import com.moaz.exception.BookException;
import com.moaz.mapper.BookMapper;
import com.moaz.model.Book;
import com.moaz.payload.dto.BookDTO;
import com.moaz.payload.request.BookSearchRequest;
import com.moaz.payload.response.PageResponse;
import com.moaz.repo.BookRepo;
import com.moaz.service.BookService;
import com.moaz.service.ProfileImageValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookServiceImpl implements BookService {

	private final BookRepo bookRepo;
	private final BookMapper bookMapper;
	private final ProfileImageValidator imageValidator;

	@Override
	public BookDTO createBook(BookDTO bookDTO) throws BookException {
		validateRequiredBookDetails(bookDTO);
		validateCoverImage(bookDTO);

		if (bookRepo.existsByIsbn(bookDTO.getIsbn())) {
			throw new BookException("Book with ISBN " + bookDTO.getIsbn() +
							 " already exists");
		}

		Book book = bookMapper.toEntity(bookDTO);

		book.isAvailableCopiesValid();
		Book savedBook = bookRepo.save(book);

		return bookMapper.toDTO(savedBook);
	}

	private void validateRequiredBookDetails(BookDTO bookDTO) throws BookException {
		if (bookDTO.getIsbn() == null || bookDTO.getIsbn().isBlank()
						|| bookDTO.getTitle() == null || bookDTO.getTitle().isBlank()
						|| bookDTO.getAuthor() == null || bookDTO.getAuthor().isBlank()
						|| bookDTO.getGenreId() == null
						|| bookDTO.getPublisher() == null || bookDTO.getPublisher().isBlank()
						|| bookDTO.getPublicationDate() == null
						|| bookDTO.getLanguage() == null || bookDTO.getLanguage().isBlank()
						|| bookDTO.getPages() == null
						|| bookDTO.getDescription() == null || bookDTO.getDescription().isBlank()
						|| bookDTO.getTotalCopies() == null || bookDTO.getTotalCopies() < 1
						|| bookDTO.getAvailableCopies() == null
						|| bookDTO.getPrice() == null
						|| bookDTO.getCoverImageUrl() == null
						|| bookDTO.getCoverImageUrl().isBlank()) {
			throw new BookException(
							"Every book field is required, including its cover image.");
		}
	}

	@Override
	public List<BookDTO> createBooksBulk(List<BookDTO> bookDTOs) throws BookException {

		List<BookDTO> createdBooks = new ArrayList<>();

		for (BookDTO bookDTO : bookDTOs) {
			BookDTO book = createBook(bookDTO);
			createdBooks.add(book);
		}
		return createdBooks;
	}

	@Override
	public BookDTO getBookById(Long bookId) throws BookException {

		Book book = bookRepo.findById(bookId)
						.orElseThrow(() -> new BookException("Book not found!"));

		return bookMapper.toDTO(book);
	}

	@Override
	public BookDTO getBookByISBN(String isbn) throws BookException {
		Book book = bookRepo.findByIsbn(isbn)
						.orElseThrow(() -> new BookException("Book not found!"));

		return bookMapper.toDTO(book);
	}

	@Override
	public BookDTO updateBook(Long bookId, BookDTO bookDTO) throws BookException {
		validateCoverImage(bookDTO);

		Book existingBook = bookRepo.findById(bookId)
						.orElseThrow(() -> new BookException("Book not fund!"));

		bookMapper.updateEntityFromDTO(bookDTO, existingBook);
		existingBook.isAvailableCopiesValid();
		Book savedBook = bookRepo.save(existingBook);
		return bookMapper.toDTO(savedBook);
	}

	private void validateCoverImage(BookDTO bookDTO) throws BookException {
		String coverImage = bookDTO.getCoverImageUrl();
		if (coverImage != null && coverImage.startsWith("data:")) {
			bookDTO.setCoverImageUrl(imageValidator.validateBookCover(coverImage));
		}
	}

	@Override
	public void deleteBook(Long bookId) throws BookException {

		Book existingBook = bookRepo.findById(bookId).orElseThrow(
						() -> new BookException("Book not found!")
		);

		existingBook.setActive(false);
		bookRepo.save(existingBook);
	}

	@Override
	public void hardDeleteBook(Long bookId) throws BookException {
		Book existingBook = bookRepo.findById(bookId).orElseThrow(
						() -> new BookException("Book not found!")
		);

		bookRepo.delete(existingBook);
	}

	@Override
	public PageResponse<BookDTO> searchBooksWithFilters(BookSearchRequest searchRequest) {

		Pageable pageable = createPageable(searchRequest.getPage(),
						searchRequest.getSize(),
						searchRequest.getSortBy(),
						searchRequest.getSortDirection());

		boolean availableOnly = Boolean.TRUE.equals(searchRequest.getAvailableOnly());

		Page<Book> bookPage = bookRepo.searchBooksWithFilters(
				searchRequest.getSearchTerm(),
				searchRequest.getGenreId(),
				availableOnly,
				Boolean.TRUE.equals(searchRequest.getCheckedOutOnly()),
				searchRequest.getActive(),
				pageable
		);

		return convertToPageResponse(bookPage);
	}

	@Override
	public long getTotalActiveBooks() {
		return bookRepo.countByActiveTrue();
	}

	@Override
	public long getTotalAvailableBooks() {
		return bookRepo.countAvailableBooks();
	}

	private Pageable createPageable(int page, int size, String sortBy, String sortDirection) {

		size = Math.min(size, 10);
		size = Math.max(size, 1);

		Sort sort = sortDirection.equalsIgnoreCase("ASC")
						?Sort.by(sortBy).ascending():Sort.by(sortBy).descending();

		return PageRequest.of(page, size, sort);

	}

	private PageResponse<BookDTO> convertToPageResponse(Page<Book> books) {

		List<BookDTO> bookDTOs = books.getContent()
						.stream()
						.map(bookMapper::toDTO)
						.collect(Collectors.toList());

		return new PageResponse<>(bookDTOs,
						books.getNumber(),
						books.getSize(),
						books.getTotalElements(),
						books.getTotalPages(),
						books.isLast(),
						books.isFirst(),
						books.isEmpty()
		);
	}
}
