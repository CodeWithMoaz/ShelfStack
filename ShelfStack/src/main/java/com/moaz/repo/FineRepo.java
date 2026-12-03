package com.moaz.repo;

import com.moaz.domain.FineStatus;
import com.moaz.domain.FineType;
import com.moaz.model.Fine;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public interface FineRepo extends JpaRepository<Fine, Long> {

	@Modifying
	@Query("update Fine f set f.waivedBy = null where f.waivedBy.id = :userId")
	int clearWaivedByUser(@Param("userId") Long userId);

	@Modifying
	@Query("update Fine f set f.processedBy = null where f.processedBy.id = :userId")
	int clearProcessedByUser(@Param("userId") Long userId);

	@Modifying
	@Query("delete from Fine f where f.user.id = :userId " +
					"or f.bookLoan.user.id = :userId")
	int deleteAllForUser(@Param("userId") Long userId);

	@Query("""
			select f from Fine f 
			where (:userId is null or f.user.id = :userId)
			and (:status is null or f.status = :status)
			and (:type is null or f.type = :type)
			ORDER BY f.createdAt DESC 
	""")
	Page<Fine> findAllWithFilters(
					@Param("userId") Long userId,
					@Param("status")FineStatus status,
					@Param("type")FineType type,
					Pageable pageable);

	List<Fine> findByUserId(Long userId);

	List<Fine> findByUserIdAndType(Long userId, FineType type);

	@Query("""
			select f from Fine f
			where f.user.blocked = false
			and f.status in :statuses
			and (
				(f.dueDate is not null and f.dueDate < :today)
				or (f.dueDate is null and f.createdAt < :legacyDueCutoff)
			)
			order by f.dueDate asc, f.createdAt asc
			""")
	List<Fine> findOverdueFines(
					@Param("statuses") List<FineStatus> statuses,
					@Param("today") LocalDate today,
					@Param("legacyDueCutoff") LocalDateTime legacyDueCutoff);

}
