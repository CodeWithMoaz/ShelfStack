package com.moaz.repo;

import com.moaz.domain.BookLoanStatus;
import com.moaz.model.BookLoan;
import com.moaz.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface BookLoanRepo extends JpaRepository<BookLoan, Long> {

	Page<BookLoan> findByUserId(Long userId, Pageable pageable);

	List<BookLoan> findAllByUser_Id(Long userId);

	long deleteByUser_Id(Long userId);

	Page<BookLoan> findByStatusAndUser(BookLoanStatus status, User user, Pageable pageable);

	Page<BookLoan> findByStatus(BookLoanStatus status, Pageable pageable);

	Page<BookLoan> findByStatusIn(Collection<BookLoanStatus> statuses, Pageable pageable);

	Page<BookLoan> findByBookId(Long bookId, Pageable pageable);

	List<BookLoan> findByBookId(Long bookId);

	boolean existsByUserIdAndBookIdAndStatus(
					Long userId,
					Long bookId,
					BookLoanStatus status);

	boolean existsByUserIdAndBookIdAndStatusIn(
					Long userId,
					Long bookId,
					Collection<BookLoanStatus> statuses);

	long countByUserIdAndStatusIn(Long userId, Collection<BookLoanStatus> statuses);

	long countByUserIdAndBookIdAndStatusIn(
					Long userId,
					Long bookId,
					Collection<BookLoanStatus> statuses);

	long countByUserIdAndStatus(Long userId, BookLoanStatus status);

	Page<BookLoan> findByDueDateBeforeAndStatusIn(
					LocalDate date,
					Collection<BookLoanStatus> statuses,
					Pageable pageable);

	@Query("""
					select bl from BookLoan bl
					where lower(bl.book.title) like lower(concat('%', :searchTerm, '%'))
						or lower(bl.book.author) like lower(concat('%', :searchTerm, '%'))
						or lower(bl.user.fullName) like lower(concat('%', :searchTerm, '%'))
						or lower(bl.user.email) like lower(concat('%', :searchTerm, '%'))
					""")
	Page<BookLoan> searchByTerm(
					@Param("searchTerm") String searchTerm,
					Pageable pageable);

	@Query("""
					select bl from BookLoan bl
					where bl.status in :statuses
						and (
							lower(bl.book.title) like lower(concat('%', :searchTerm, '%'))
							or lower(bl.book.author) like lower(concat('%', :searchTerm, '%'))
							or lower(bl.user.fullName) like lower(concat('%', :searchTerm, '%'))
							or lower(bl.user.email) like lower(concat('%', :searchTerm, '%'))
						)
					""")
	Page<BookLoan> searchByStatusesAndTerm(
					@Param("statuses") Collection<BookLoanStatus> statuses,
					@Param("searchTerm") String searchTerm,
					Pageable pageable);

	@Query("select bl from BookLoan bl where bl.checkoutDate between :startDate and :endDate")
	Page<BookLoan> findBookLoansByDateRange(
					@Param("startDate") LocalDate startDate,
					@Param("endDate") LocalDate endDate,
					Pageable pageable);
}
