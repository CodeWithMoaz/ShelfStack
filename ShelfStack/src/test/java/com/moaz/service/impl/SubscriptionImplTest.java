package com.moaz.service.impl;

import com.moaz.domain.UserRole;
import com.moaz.mapper.SubscriptionMapper;
import com.moaz.model.Subscription;
import com.moaz.model.SubscriptionPlan;
import com.moaz.model.User;
import com.moaz.payload.dto.SubscriptionDTO;
import com.moaz.payload.response.PaymentInitiateResponse;
import com.moaz.repo.SubscriptionPlanRepo;
import com.moaz.repo.SubscriptionRepo;
import com.moaz.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class SubscriptionImplTest {

	private SubscriptionRepo subscriptionRepo;
	private SubscriptionMapper subscriptionMapper;
	private UserService userService;
	private SubscriptionPlanRepo subscriptionPlanRepo;
	private SubscriptionImpl subscriptionService;

	@BeforeEach
	void setUp() {
		subscriptionRepo = mock(SubscriptionRepo.class);
		subscriptionMapper = mock(SubscriptionMapper.class);
		userService = mock(UserService.class);
		subscriptionPlanRepo = mock(SubscriptionPlanRepo.class);
		subscriptionService = new SubscriptionImpl(
						subscriptionRepo,
						subscriptionMapper,
						userService,
						subscriptionPlanRepo);
	}

	@Test
	void switchingPlanActivatesDatabaseMembershipWithoutPayment() throws Exception {
		User member = User.builder().id(12L).role(UserRole.ROLE_USER).build();
		SubscriptionPlan previousPlan = SubscriptionPlan.builder()
						.id(1L)
						.name("Basic")
						.build();
		Subscription previous = Subscription.builder()
						.user(member)
						.plan(previousPlan)
						.startDate(LocalDate.now().minusDays(1))
						.endDate(LocalDate.now().plusDays(10))
						.isActive(true)
						.build();
		SubscriptionPlan selectedPlan = SubscriptionPlan.builder()
						.id(2L)
						.name("Reader Plus")
						.planCode("READER_PLUS")
						.durationDays(30)
						.price(2500L)
						.maxBooksAllowed(5)
						.maxDaysPerBook(21)
						.isActive(true)
						.build();
		when(userService.getCurrentUser()).thenReturn(member);
		when(subscriptionPlanRepo.findById(2L))
						.thenReturn(Optional.of(selectedPlan));
		when(subscriptionRepo.findActiveSubscriptionByUserId(
						eq(member.getId()), any(LocalDate.class)))
						.thenReturn(Optional.of(previous));
		when(subscriptionRepo.findByUser_IdAndIsActiveTrue(member.getId()))
						.thenReturn(List.of(previous));
		when(subscriptionRepo.save(any(Subscription.class)))
						.thenAnswer(invocation -> invocation.getArgument(0));

		SubscriptionDTO request = new SubscriptionDTO();
		request.setPlanId(selectedPlan.getId());

		PaymentInitiateResponse response = subscriptionService.subscribe(request);

		assertTrue(response.getSuccess());
		assertNull(response.getCheckoutUrl());
		assertFalse(previous.getIsActive());

		ArgumentCaptor<Subscription> savedSubscription =
						ArgumentCaptor.forClass(Subscription.class);
		verify(subscriptionRepo).save(savedSubscription.capture());
		Subscription saved = savedSubscription.getValue();
		assertEquals(member, saved.getUser());
		assertEquals(selectedPlan, saved.getPlan());
		assertTrue(saved.getIsActive());
		assertEquals(LocalDate.now(), saved.getStartDate());
		assertEquals(LocalDate.now().plusDays(30), saved.getEndDate());
		assertEquals(5, saved.getMaxBookAllowed());
		assertEquals(21, saved.getMaxDaysPerBook());
		assertEquals("Activated without payment.", saved.getNotes());
	}

	@Test
	void adminCanResolveTheMemberSubscriptionForReservationApproval()
					throws Exception {
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		Subscription memberSubscription = new Subscription();
		SubscriptionDTO expected = new SubscriptionDTO();
		when(userService.getCurrentUser()).thenReturn(admin);
		when(subscriptionRepo.findActiveSubscriptionByUserId(
						eq(42L), any(LocalDate.class)))
						.thenReturn(Optional.of(memberSubscription));
		when(subscriptionMapper.toDTO(memberSubscription)).thenReturn(expected);

		SubscriptionDTO actual =
						subscriptionService.getUsersActiveSubscriptions(42L);

		assertSame(expected, actual);
		verify(subscriptionRepo).findActiveSubscriptionByUserId(
						eq(42L), any(LocalDate.class));
	}
}
