package com.moaz.repo;

import com.moaz.model.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionPlanRepo extends JpaRepository<SubscriptionPlan, Long> {

	Boolean existsByPlanCode(String planCode);

	SubscriptionPlan findByPlanCode(String planCode);

}
