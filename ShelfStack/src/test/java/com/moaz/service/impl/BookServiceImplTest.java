package com.moaz.service.impl;

import com.moaz.exception.BookException;
import com.moaz.mapper.BookMapper;
import com.moaz.payload.dto.BookDTO;
import com.moaz.repo.BookRepo;
import com.moaz.service.ProfileImageValidator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class BookServiceImplTest {

	private BookRepo bookRepo;
	private BookMapper bookMapper;
	private ProfileImageValidator imageValidator;
	private BookServiceImpl bookService;

	@BeforeEach
	void setUp() {
		bookRepo = mock(BookRepo.class);
		bookMapper = mock(BookMapper.class);
		imageValidator = mock(ProfileImageValidator.class);
		bookService = new BookServiceImpl(bookRepo, bookMapper, imageValidator);
	}

	@Test
	void rejectsBookCreationWhenAnyRequiredDetailIsMissing() {
		BookDTO book = BookDTO.builder()
						.isbn("978-1-4028-1101-1")
						.title("A complete title")
						.author("A complete author")
						.genreId(1L)
						.build();

		assertThrows(BookException.class, () -> bookService.createBook(book));
		verifyNoInteractions(bookRepo, bookMapper, imageValidator);
	}
}
