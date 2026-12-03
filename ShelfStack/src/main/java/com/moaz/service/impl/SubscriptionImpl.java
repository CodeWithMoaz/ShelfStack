package com.moaz.service.impl;

import com.moaz.exception.SubscriptionException;
import com.moaz.domain.UserRole;
import com.moaz.mapper.SubscriptionMapper;
import com.moaz.model.Subscription;
import com.moaz.model.SubscriptionPlan;
import com.moaz.model.User;
import com.moaz.payload.dto.SubscriptionDTO;
import com.moaz.payload.response.PaymentInitiateResponse;
import com.moaz.repo.SubscriptionPlanRepo;
import com.moaz.repo.SubscriptionRepo;
import com.moaz.service.SubscriptionService;
import com.moaz.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SubscriptionImpl implements SubscriptionService {

	private final SubscriptionRepo subscriptionRepo;
	private final SubscriptionMapper subscriptionMapper;
	private final UserService userService;
	private final SubscriptionPlanRepo subscriptionPlanRepo;

	@Override
	@Transactional
	public PaymentInitiateResponse subscribe(SubscriptionDTO subscriptionDTO) throws Exception {

		User user = userService.getCurrentUser();

		SubscriptionPlan plan = subscriptionPlanRepo
						.findById(subscriptionDTO.getPlanId()).orElseThrow(
								() -> new Exception("Plan not found!")
		);
		if (!Boolean.TRUE.equals(plan.getIsActive())) {
			throw new Exception("This subscription plan is not available.");
		}

		Subscription activeSubscription = subscriptionRepo
						.findActiveSubscriptionByUserId(user.getId(), LocalDate.now())
						.orElse(null);
		if (activeSubscription != null
						&& activeSubscription.getPlan().getId().equals(plan.getId())) {
			return PaymentInitiateResponse.builder()
							.amount(plan.getPrice())
							.description("Library Subscription - " + plan.getName())
							.success(true)
							.message("You are already on the " + plan.getName() + " plan.")
							.build();
		}

		LocalDateTime now = LocalDateTime.now();
		for (Subscription previousSubscription :
						subscriptionRepo.findByUser_IdAndIsActiveTrue(user.getId())) {
			previousSubscription.setIsActive(false);
			previousSubscription.setCancelledAt(now);
			previousSubscription.setCancellationReason(
							"Replaced by the " + plan.getName() + " plan.");
		}

		Subscription subscription = new Subscription();
		subscription.setUser(user);
		subscription.setPlan(plan);
		subscription.setStartDate(LocalDate.now());
		subscription.setIsActive(true);
		subscription.initializeFromPlan();
		subscription.setIsActive(true);
		subscription.setNotes("Activated without payment.");
		subscriptionRepo.save(subscription);

		return PaymentInitiateResponse.builder()
						.amount(plan.getPrice())
						.description("Library Subscription - " + plan.getName())
						.success(true)
						.message(activeSubscription == null
										? plan.getName() + " plan activated successfully."
										: "Your membership has been switched to the "
														+ plan.getName() + " plan.")
						.build();
	}

	@Override
	public SubscriptionDTO getUsersActiveSubscriptions(Long userId) throws Exception {

		User currentUser = userService.getCurrentUser();
		Long targetUserId = userId == null ? currentUser.getId() : userId;
		if (!targetUserId.equals(currentUser.getId())
						&& currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new SubscriptionException(
							"You can only view your own active subscription.");
		}

		Subscription subscription = subscriptionRepo
										.findActiveSubscriptionByUserId(
														targetUserId, LocalDate.now())
										.orElseThrow(() -> new SubscriptionException(
														"No active subscription found!"));

		return subscriptionMapper.toDTO(subscription);
	}

	@Override
	@Transactional
	public SubscriptionDTO cancelSubscription(Long subscriptionId, String reason) throws Exception {

		Subscription subscription = subscriptionRepo.findById(subscriptionId)
						.orElseThrow(() -> new SubscriptionException(
										"Subscription with ID " + subscriptionId + " not found!"
						));

		User currentUser = userService.getCurrentUser();
		if (!subscription.getUser().getId().equals(currentUser.getId())
						&& currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new SubscriptionException(
							"You can only cancel your own subscription.");
		}

		if (!subscription.getIsActive()) {

			throw new SubscriptionException("Subscription is already inactive!");
		}

		subscription.setIsActive(false);
		subscription.setCancelledAt(LocalDateTime.now());
		subscription.setCancellationReason(
						reason != null ? reason : "Cancelled by user");

		subscription =  subscriptionRepo.save(subscription);

		return subscriptionMapper.toDTO(subscription);
	}

	@Override
	public SubscriptionDTO activateSubscription(Long subscriptionId, Long paymentId) throws SubscriptionException {

		Subscription subscription = subscriptionRepo.findById(subscriptionId)
						.orElseThrow(
							() -> new SubscriptionException("Subscription not find by ID!")
						);

		// verify payment (todo)

		subscription.setIsActive(true);
//		subscription.setStartDate(LocalDate.now());
//		subscription.calculateEndDate();

		subscription = subscriptionRepo.save(subscription);

		return subscriptionMapper.toDTO(subscription);
	}

	@Override
	public List<SubscriptionDTO> getAllSubscriptions(Pageable pageable) {

		List<Subscription> subscriptions = subscriptionRepo.findAll();

		return subscriptionMapper.toDTOList(subscriptions);
	}

	@Override
	public void deactivateExpiredSubscriptions() throws Exception {

		List<Subscription> expiredSubscriptions =
						subscriptionRepo.findExpiredActiveSubscriptions(LocalDate.now());

		for (Subscription subscription : expiredSubscriptions) {
			subscription.setIsActive(false);
			subscriptionRepo.save(subscription);
		}

	}
}
