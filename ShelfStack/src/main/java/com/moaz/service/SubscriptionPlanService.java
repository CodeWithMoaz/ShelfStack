package com.moaz.service;

import com.moaz.model.SubscriptionPlan;
import com.moaz.payload.dto.SubscriptionPlanDTO;

import java.util.List;

public interface SubscriptionPlanService {

	SubscriptionPlanDTO createSubscriptionPlan(SubscriptionPlanDTO planDTO) throws Exception;

	SubscriptionPlanDTO updateSubscriptionPlan(Long planId,
	                                           SubscriptionPlanDTO planDTO) throws Exception;

	void deleteSubscriptionPlan(Long planId) throws Exception;

	List<SubscriptionPlanDTO> getAllSubscriptionPlan();

	SubscriptionPlan getBySubscriptionPlanCode(String subscriptionPlanCode) throws Exception;
}
