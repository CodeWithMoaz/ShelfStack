package com.moaz.mapper;

import com.moaz.model.Fine;
import com.moaz.model.Book;
import com.moaz.model.BookLoan;
import com.moaz.payload.dto.FineDTO;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;

class FineMapperTest {

	@Test
	void derivesPaymentDeadlineForLegacyFineWithoutDueDate() {
		LocalDateTime createdAt = LocalDateTime.now().minusDays(10);
		Fine fine = Fine.builder().createdAt(createdAt).build();

		assertEquals(
						createdAt.toLocalDate().plusDays(Fine.PAYMENT_DUE_DAYS),
						new FineMapper().toDTO(fine).getDueDate());
	}

	@Test
	void mapsBookDetailsAndRealCoverForFineCard() {
		Book book = new Book();
		book.setId(8L);
		book.setTitle("Example title");
		book.setAuthor("Example author");
		book.setIsbn("1234567890");
		book.setCoverImageUrl("https://covers.example/book.jpg");
		Fine fine = Fine.builder()
						.bookLoan(BookLoan.builder().book(book).build())
						.build();

		FineDTO result = new FineMapper().toDTO(fine);

		assertEquals(8L, result.getBookId());
		assertEquals("Example title", result.getBookTitle());
		assertEquals("Example author", result.getBookAuthor());
		assertEquals("https://covers.example/book.jpg", result.getBookCoverImageUrl());
	}
}
