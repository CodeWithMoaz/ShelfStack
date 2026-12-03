package com.moaz.service;

import com.moaz.exception.SubscriptionException;
import com.moaz.payload.dto.SubscriptionDTO;
import com.moaz.payload.response.PaymentInitiateResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface SubscriptionService {

	//SubscriptionDTO subscribe(SubscriptionDTO subscriptionDTO) throws Exception;
	PaymentInitiateResponse subscribe(SubscriptionDTO subscriptionDTO) throws Exception;

	SubscriptionDTO getUsersActiveSubscriptions(Long userId) throws Exception;

	SubscriptionDTO cancelSubscription(Long subscriptionId, String reason) throws Exception;

	SubscriptionDTO activateSubscription(Long subscriptionId, Long paymentId) throws SubscriptionException;

	List<SubscriptionDTO> getAllSubscriptions(Pageable pageable);

	void deactivateExpiredSubscriptions() throws Exception;

}
