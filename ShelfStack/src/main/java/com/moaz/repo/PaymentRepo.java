package com.moaz.repo;

import com.moaz.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepo extends JpaRepository<Payment, Long> {

	@Modifying
	@Query("delete from Payment p where p.user.id = :userId " +
					"or p.subscription.id in " +
					"(select s.id from Subscription s where s.user.id = :userId)")
	int deleteAllForUser(@Param("userId") Long userId);
}
