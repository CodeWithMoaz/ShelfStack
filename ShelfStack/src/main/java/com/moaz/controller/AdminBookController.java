
package com.moaz.controller;

import com.moaz.exception.BookException;
import com.moaz.payload.dto.BookDTO;
import com.moaz.payload.request.BookSearchRequest;
import com.moaz.payload.response.PageResponse;
import com.moaz.service.BookService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/admin/books")
public class AdminBookController {

	private final BookService bookService;

	@PostMapping
	public ResponseEntity<BookDTO> createBook(
			@Valid @RequestBody BookDTO bookDTO) throws BookException {

		BookDTO createBookDTO = bookService.createBook(bookDTO);
		return ResponseEntity.ok(createBookDTO);
	}

	@GetMapping
	public ResponseEntity<PageResponse<BookDTO>> getAllBooks(
			@ModelAttribute BookSearchRequest searchRequest) {

		PageResponse<BookDTO> books =
				bookService.searchBooksWithFilters(searchRequest);

		return ResponseEntity.ok(books);
	}
}
