package com.moaz.mapper;

import com.moaz.exception.SubscriptionException;
import com.moaz.model.Subscription;
import com.moaz.model.SubscriptionPlan;
import com.moaz.model.User;
import com.moaz.payload.dto.SubscriptionDTO;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
public class SubscriptionMapper {

	public SubscriptionDTO toDTO(Subscription subscription) {

		if (subscription == null) {
			return null;
		}

		SubscriptionDTO dto = new SubscriptionDTO();
		dto.setId(subscription.getId());

		if (subscription.getUser() != null) {

			dto.setUserId(subscription.getUser().getId());
			dto.setUserName(subscription.getUser().getFullName());
			dto.setUserEmail(subscription.getUser().getEmail());
		}

		if (subscription.getPlan() != null) {
			dto.setPlanId(subscription.getPlan().getId());
		}

		dto.setPlanName(subscription.getPlan().getName());
		dto.setPlanCode(subscription.getPlanCode());
		dto.setPrice(subscription.getPrice());

		dto.setStartDate(subscription.getStartDate());
		dto.setEndDate(subscription.getEndDate());
		dto.setIsActive(subscription.getIsActive());
		dto.setMaxBookAllowed(subscription.getMaxBookAllowed());
		dto.setMaxDaysPerBook(subscription.getMaxDaysPerBook());
		if (subscription.getPlan() != null) {
			dto.setMaxReservationsAllowed(
							subscription.getPlan().getMaxReservationsAllowed());
			dto.setMaxCopiesPerBook(subscription.getPlan().getMaxCopiesPerBook());
		}
		dto.setAutoRenew(subscription.getAutoRenew());
		dto.setCancelledAt(subscription.getCancelledAt());
		dto.setCancellationReason(subscription.getCancellationReason());
		dto.setNotes(subscription.getNotes());
		dto.setCreatedAt(subscription.getCreatedAt());
		dto.setUpdatedAt(subscription.getUpdatedAt());

		dto.setDaysRemaining(subscription.getDaysRemaining());
		dto.setIsValid(subscription.isValid());
		dto.setIsExpired(subscription.isExpired());

		return dto;
	}

	public Subscription toEntity(SubscriptionDTO dto,
	                             SubscriptionPlan plan,
	                             User user) throws SubscriptionException {

		if (dto == null) {
			return null;
		}

		Subscription subscription = new Subscription();
		subscription.setId(dto.getId());
		subscription.setUser(user);
		subscription.setPlan(plan);
		subscription.setNotes(dto.getNotes());

		return subscription;
	}

	public List<SubscriptionDTO> toDTOList(List<Subscription> subscriptions) {

		if (subscriptions == null) {
			return null;
		}

		return subscriptions.stream()
						.map(this::toDTO)
						.collect(Collectors.toList());
	}


}
