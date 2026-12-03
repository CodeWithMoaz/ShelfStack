package com.moaz.service.impl;

import com.moaz.domain.ReservationStatus;
import com.moaz.domain.UserRole;
import com.moaz.mapper.ReservationMapper;
import com.moaz.model.Book;
import com.moaz.model.Reservation;
import com.moaz.model.User;
import com.moaz.payload.dto.SubscriptionDTO;
import com.moaz.payload.request.ReservationRequest;
import com.moaz.repo.BookLoanRepo;
import com.moaz.repo.BookRepo;
import com.moaz.repo.ReservationRepo;
import com.moaz.service.BookLoanService;
import com.moaz.service.SubscriptionService;
import com.moaz.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

class ReservationServiceImplTest {

	private BookLoanRepo bookLoanRepo;
	private UserService userService;
	private BookRepo bookRepo;
	private ReservationRepo reservationRepo;
	private ReservationMapper reservationMapper;
	private BookLoanService bookLoanService;
	private SubscriptionService subscriptionService;
	private ReservationServiceImpl reservationService;
	private User member;
	private Book book;
	private SubscriptionDTO subscription;

	@BeforeEach
	void setUp() throws Exception {
		bookLoanRepo = mock(BookLoanRepo.class);
		userService = mock(UserService.class);
		bookRepo = mock(BookRepo.class);
		reservationRepo = mock(ReservationRepo.class);
		reservationMapper = mock(ReservationMapper.class);
		bookLoanService = mock(BookLoanService.class);
		subscriptionService = mock(SubscriptionService.class);
		reservationService = new ReservationServiceImpl(
						bookLoanRepo,
						userService,
						bookRepo,
						reservationRepo,
						reservationMapper,
						bookLoanService,
						subscriptionService);

		member = User.builder().id(10L).role(UserRole.ROLE_USER).build();
		book = new Book();
		book.setId(20L);
		book.setActive(true);
		book.setTotalCopies(10);
		book.setAvailableCopies(10);
		subscription = new SubscriptionDTO();
		subscription.setPlanName("Reader");
		subscription.setMaxReservationsAllowed(8);
		subscription.setMaxBookAllowed(8);
		subscription.setMaxCopiesPerBook(2);

		when(userService.getCurrentUser()).thenReturn(member);
		when(userService.findById(member.getId())).thenReturn(member);
		when(bookRepo.findById(book.getId())).thenReturn(Optional.of(book));
		when(subscriptionService.getUsersActiveSubscriptions(member.getId()))
						.thenReturn(subscription);
		when(reservationRepo.save(any(Reservation.class))).thenAnswer(
						invocation -> invocation.getArgument(0));
	}

	@Test
	void reservesMultipleCopiesWithinPlanLimits() throws Exception {
		ReservationRequest request = ReservationRequest.builder()
						.bookId(book.getId())
						.quantity(2)
						.build();

		reservationService.createReservationForUser(request, member.getId());

		ArgumentCaptor<Reservation> reservation =
						ArgumentCaptor.forClass(Reservation.class);
		verify(reservationRepo).save(reservation.capture());
		assertEquals(2, reservation.getValue().getQuantity());
	}

	@Test
	void rejectsReservationThatExceedsPlanCopyLimitForOneTitle()
					throws Exception {
		when(bookLoanRepo.countByUserIdAndBookIdAndStatusIn(
						anyLong(), anyLong(), any()))
						.thenReturn(1L);

		ReservationRequest request = ReservationRequest.builder()
						.bookId(book.getId())
						.quantity(2)
						.build();

		assertThrows(
						Exception.class,
						() -> reservationService.createReservationForUser(
										request, member.getId()));
		verify(reservationRepo, never()).save(any(Reservation.class));
	}

	@Test
	void fulfillingReservationHoldsCopiesForThreeDaysWithoutStartingLoans()
					throws Exception {
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		Reservation reservation = Reservation.builder()
						.id(30L)
						.user(member)
						.book(book)
						.quantity(3)
						.status(ReservationStatus.PENDING)
						.build();
		when(userService.getCurrentUser()).thenReturn(admin);
		when(reservationRepo.findByIdForUpdate(reservation.getId()))
						.thenReturn(Optional.of(reservation));

		reservationService.fulfillReservation(reservation.getId());

		verify(bookLoanService, never()).checkoutBookForUser(anyLong(), any());
		assertEquals(ReservationStatus.AVAILABLE, reservation.getStatus());
		assertEquals(7, book.getAvailableCopies());
		assertEquals(
						reservation.getAvailableAt().plusDays(3),
						reservation.getAvailableUntil());
	}

	@Test
	void pickingUpReservationStartsOneLoanPerReservedCopy() throws Exception {
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		Reservation reservation = Reservation.builder()
						.id(31L)
						.user(member)
						.book(book)
						.quantity(2)
						.status(ReservationStatus.AVAILABLE)
						.availableAt(LocalDateTime.now())
						.availableUntil(LocalDateTime.now().plusDays(3))
						.build();
		book.setAvailableCopies(8);
		when(userService.getCurrentUser()).thenReturn(admin);
		when(reservationRepo.findByIdForUpdate(reservation.getId()))
						.thenReturn(Optional.of(reservation));
		when(reservationRepo.save(any(Reservation.class))).thenAnswer(
						invocation -> invocation.getArgument(0));

		reservationService.pickupReservation(reservation.getId());

		verify(bookLoanService, times(2)).checkoutReservedBookForUser(
						eq(member.getId()), any());
		assertEquals(ReservationStatus.FULFILLED, reservation.getStatus());
		assertEquals(8, book.getAvailableCopies());
	}

	@Test
	void expiredPickupWindowReturnsReservedCopiesToShelf() {
		Reservation reservation = Reservation.builder()
						.id(32L)
						.user(member)
						.book(book)
						.quantity(2)
						.status(ReservationStatus.AVAILABLE)
						.availableUntil(LocalDateTime.now().minusSeconds(1))
						.build();
		book.setAvailableCopies(8);
		when(reservationRepo.findExpiredReservations(
						eq(ReservationStatus.AVAILABLE), any(LocalDateTime.class)))
						.thenReturn(List.of(reservation));

		reservationService.expireReadyReservations();

		assertEquals(ReservationStatus.EXPIRED, reservation.getStatus());
		assertEquals(10, book.getAvailableCopies());
	}

	@Test
	void cancellingReadyReservationReturnsReservedCopiesToShelf() throws Exception {
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		Reservation reservation = Reservation.builder()
						.id(33L)
						.user(member)
						.book(book)
						.quantity(2)
						.status(ReservationStatus.AVAILABLE)
						.build();
		book.setAvailableCopies(8);
		when(userService.getCurrentUser()).thenReturn(admin);
		when(reservationRepo.findByIdForUpdate(reservation.getId()))
						.thenReturn(Optional.of(reservation));
		when(reservationRepo.save(any(Reservation.class))).thenAnswer(
						invocation -> invocation.getArgument(0));

		reservationService.cancelReservation(reservation.getId());

		assertEquals(ReservationStatus.CANCELLED, reservation.getStatus());
		assertEquals(10, book.getAvailableCopies());
	}
}
