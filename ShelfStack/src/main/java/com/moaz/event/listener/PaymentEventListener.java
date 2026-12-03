package com.moaz.event.listener;

import com.moaz.exception.SubscriptionException;
import com.moaz.model.Payment;
import com.moaz.service.SubscriptionService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import static com.moaz.domain.PaymentType.*;

@Component
@RequiredArgsConstructor
public class PaymentEventListener {

	private final SubscriptionService subscriptionService;

	@EventListener
	@Transactional
	public void handlePaymentSuccess(Payment payment) throws SubscriptionException {

		switch (payment.getPaymentType()) {

			case FINE:
			case LOST_BOOK_PENALTY:
			case DAMAGED_BOOK_PENALTY:
				break;

			case MEMBERSHIP:
				subscriptionService.activateSubscription(payment.getSubscription().getId(),
								payment.getId());


		}
	}
}
