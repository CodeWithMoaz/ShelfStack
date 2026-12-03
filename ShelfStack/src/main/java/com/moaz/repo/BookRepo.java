package com.moaz.repo;

import com.moaz.model.Book;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface BookRepo extends JpaRepository<Book,Long> {

	Optional<Book> findByIsbn(String isbn);

	boolean existsByIsbn(String isbn);

	//? book="java programming" - java, prog OK, progress not OK

	@Query("select b from Book b where " +
					"(:searchTerm is null OR " +
					"lower(b.title) like lower(concat ('%', :searchTerm, '%')) OR " +
					"lower(b.author) like lower(concat ('%', :searchTerm, '%')) OR " +
					"lower(b.isbn) like lower(concat ('%', :searchTerm, '%'))) AND " +
					"(:genreId is null OR b.genre.id=:genreId) AND " +
					"(:availableOnly = false OR b.availableCopies>0) AND " +
					"(:checkedOutOnly = false OR b.availableCopies=0) AND " +
					"(:active is null OR b.active=:active)"
	)
	Page<Book> searchBooksWithFilters(@Param("searchTerm") String searchTerm,
	                                  @Param("genreId") Long genreId,
	                                  @Param("availableOnly") boolean availableOnly,
	                                  @Param("checkedOutOnly") boolean checkedOutOnly,
	                                  @Param("active") Boolean active,
	                                  Pageable pageable
	);

	long countByActiveTrue();

	@Query("select count(b) from Book b " +
					"where b.availableCopies>0 and b.active=true")
	long countAvailableBooks();
}
