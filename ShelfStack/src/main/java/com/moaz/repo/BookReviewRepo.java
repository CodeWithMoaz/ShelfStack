package com.moaz.repo;

import com.moaz.model.Book;
import com.moaz.model.BookReview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookReviewRepo extends JpaRepository<BookReview, Long> {

	long deleteByUser_Id(Long userId);

	Page<BookReview> findByBook(Book book, Pageable pageable);

	boolean existsByUserIdAndBookId(Long userId, Long bookId);
}
