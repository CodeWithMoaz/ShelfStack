package com.moaz.service.impl;

import com.moaz.domain.PaymentGateway;
import com.moaz.domain.PaymentStatus;
import com.moaz.event.publisher.PaymentEventPublisher;
import com.moaz.mapper.PaymentMapper;
import com.moaz.model.Payment;
import com.moaz.model.Subscription;
import com.moaz.model.User;
import com.moaz.payload.dto.PaymentDTO;
import com.moaz.payload.request.PaymentInitiateRequest;
import com.moaz.payload.request.PaymentVerifyRequest;
import com.moaz.payload.response.PaymentInitiateResponse;
import com.moaz.payload.response.PaymentLinkResponse;
import com.moaz.repo.PaymentRepo;
import com.moaz.repo.SubscriptionRepo;
import com.moaz.repo.UserRepo;
import com.moaz.service.PaymentService;
import com.moaz.service.gateway.RazorpayService;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {


	private final UserRepo userRepo;
	private final SubscriptionRepo subscriptionRepo;
	private final PaymentRepo paymentRepo;
	private final RazorpayService razorpayService;
	private final PaymentMapper paymentMapper;
	private final PaymentEventPublisher paymentEventPublisher;

	@Override
	public PaymentInitiateResponse initiatePayment(PaymentInitiateRequest request) throws Exception {

		User user = userRepo.findById(request.getUserId()).get();

		Payment payment = new Payment();
		payment.setUser(user);
		payment.setPaymentType(request.getPaymentType());
		payment.setGateway(request.getGateway());
		payment.setAmount(request.getAmount());
		payment.setDescription(request.getDescription());
		payment.setStatus(PaymentStatus.PENDING);
		payment.setTransactionId("TXN_" + UUID.randomUUID());
		payment.setInitiatedAt(LocalDateTime.now());

		if (request.getSubscriptionId() != null) {

			Subscription sub = subscriptionRepo
							.findById(request.getSubscriptionId())
							.orElseThrow(() -> new Exception("Subscription not found!"));

			payment.setSubscription(sub);
		}

		payment = paymentRepo.save(payment);

		PaymentInitiateResponse response =  new PaymentInitiateResponse();

		if (request.getGateway() == PaymentGateway.RAZORPAY) {

			PaymentLinkResponse paymentLinkResponse = razorpayService.createPaymentLink(
							user, payment
			);

			response = PaymentInitiateResponse.builder()
							.paymentId(payment.getId())
							.gateway(payment.getGateway())
							.checkoutUrl(paymentLinkResponse.getPayment_link_url())
							.transactionId(paymentLinkResponse.getPayment_link_id())
							.amount(payment.getAmount())
							.description(payment.getDescription())
							.success(true)
							.message("Payment initiated successfully!")
							.build();

			payment.setGatewayOrderId(paymentLinkResponse.getPayment_link_id());
		}

		payment.setStatus(PaymentStatus.PROCESSING);
		paymentRepo.save(payment);

		//* payment initiate event

		return response;
	}

	@Override
	public PaymentDTO verifyPayment(PaymentVerifyRequest req) throws Exception {

		JSONObject paymentDetails = razorpayService.fetchPaymentDetails(
						req.getRazorpayPaymentId()
		);

		JSONObject notes = paymentDetails.getJSONObject("notes");
		Long paymentId = Long.parseLong(notes.optString("payment_id"));

		Payment payment = paymentRepo.findById(paymentId).get();

		boolean isValid =
						razorpayService.isValidPayment(req.getRazorpayPaymentId());

		if (PaymentGateway.RAZORPAY == payment.getGateway()) {
			if (isValid) {
				payment.setGatewayOrderId(req.getRazorpayPaymentId());
			}
		}

		if (isValid) {
			payment.setStatus(PaymentStatus.SUCCESS);
			payment.setCompletedAt(LocalDateTime.now());
			payment = paymentRepo.save(payment);

			//* publish payment success event - todo
			paymentEventPublisher.publishPaymentSuccessEvent(payment);
		}

		return paymentMapper.toDTO(payment);
	}

	@Override
	public Page<PaymentDTO> getAllPayments(Pageable pageable) {

		Page<Payment> payments = paymentRepo.findAll(pageable);

		return payments.map(paymentMapper::toDTO);
	}
}
