package com.moaz.repo;

import com.moaz.domain.ReservationStatus;
import com.moaz.model.Reservation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReservationRepo extends JpaRepository<Reservation, Long> {

	long deleteByUser_Id(Long userId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select r from Reservation r where r.id = :id")
	Optional<Reservation> findByIdForUpdate(@Param("id") Long id);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select r from Reservation r where r.status = :status and r.availableUntil <= :deadline")
	List<Reservation> findExpiredReservations(
					@Param("status") ReservationStatus status,
					@Param("deadline") LocalDateTime deadline);

	@Query("select case when count(r) > 0 then true else FALSE end from " +
					"Reservation r where r.user.id = :userId and r.book.id = :bookId " +
					"and (r.status = 'PENDING' or r.status= 'AVAILABLE')")
	 boolean hasActiveReservation(
					 @Param("userId") Long userId,
					 @Param("bookId") Long bookId);

	@Query("select count(r) from Reservation r where r.user.id = :userId " +
					"and (r.status = 'PENDING' or r.status= 'AVAILABLE')")
	long countActiveReservationsByUser(@Param("userId") Long userId);

	@Query("select coalesce(sum(r.quantity), 0) from Reservation r " +
					"where r.user.id = :userId and " +
					"(r.status = 'PENDING' or r.status = 'AVAILABLE')")
	long sumActiveCopiesByUser(@Param("userId") Long userId);

	@Query("select coalesce(sum(r.quantity), 0) from Reservation r " +
					"where r.user.id = :userId and r.book.id = :bookId and " +
					"(r.status = 'PENDING' or r.status = 'AVAILABLE')")
	long sumActiveCopiesByUserAndBook(
					@Param("userId") Long userId,
					@Param("bookId") Long bookId);

	@Query("select count(r) from Reservation r where r.book.id = :bookId " +
					"and r.status = 'PENDING'")
	long countPendingReservationsByBook(Long bookId);

	Page<Reservation> findByStatusIn(
					Collection<ReservationStatus> statuses,
					Pageable pageable);

	@Query("""
					select r from Reservation r
					where lower(r.book.title) like lower(concat('%', :searchTerm, '%'))
						or lower(r.book.author) like lower(concat('%', :searchTerm, '%'))
						or lower(r.user.fullName) like lower(concat('%', :searchTerm, '%'))
						or lower(r.user.email) like lower(concat('%', :searchTerm, '%'))
					""")
	Page<Reservation> searchByTerm(
					@Param("searchTerm") String searchTerm,
					Pageable pageable);

	@Query("""
					select r from Reservation r
					where r.status in :statuses
						and (
							lower(r.book.title) like lower(concat('%', :searchTerm, '%'))
							or lower(r.book.author) like lower(concat('%', :searchTerm, '%'))
							or lower(r.user.fullName) like lower(concat('%', :searchTerm, '%'))
							or lower(r.user.email) like lower(concat('%', :searchTerm, '%'))
						)
					""")
	Page<Reservation> searchByStatusesAndTerm(
					@Param("statuses") Collection<ReservationStatus> statuses,
					@Param("searchTerm") String searchTerm,
					Pageable pageable);

	@Query("select r from Reservation r where " +
					"(:userId is null or r.user.id = :userId) and " +
					"(:bookId is null or r.book.id = :bookId) and " +
					"(:status is null or r.status = :status) and " +
					"(:activeOnly = false  or " +
					"(r.status = 'PENDING' or r.status = 'AVAILABLE'))")
	Page<Reservation> searchReservationsWithFilters(
					@Param("userId") Long userId,
					@Param("bookId") Long bookId,
					@Param("status") ReservationStatus status,
					@Param("activeOnly") boolean activeOnly,
					Pageable pageable
	);

}
