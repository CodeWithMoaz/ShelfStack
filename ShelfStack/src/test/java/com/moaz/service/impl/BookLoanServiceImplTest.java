package com.moaz.service.impl;

import com.moaz.domain.BookLoanStatus;
import com.moaz.domain.FineStatus;
import com.moaz.domain.FineType;
import com.moaz.domain.UserRole;
import com.moaz.exception.BookException;
import com.moaz.mapper.BookLoanMapper;
import com.moaz.model.Book;
import com.moaz.model.BookLoan;
import com.moaz.model.Fine;
import com.moaz.model.User;
import com.moaz.payload.dto.SubscriptionDTO;
import com.moaz.payload.request.CheckoutRequest;
import com.moaz.payload.request.CheckinRequest;
import com.moaz.payload.request.RenewalRequest;
import com.moaz.repo.BookLoanRepo;
import com.moaz.repo.FineRepo;
import com.moaz.repo.BookRepo;
import com.moaz.service.SubscriptionService;
import com.moaz.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class BookLoanServiceImplTest {

	private UserService userService;
	private SubscriptionService subscriptionService;
	private BookRepo bookRepo;
	private BookLoanRepo bookLoanRepo;
	private FineRepo fineRepo;
	private BookLoanServiceImpl bookLoanService;
	private Book book;
	private SubscriptionDTO subscription;

	@BeforeEach
	void setUp() throws Exception {
		userService = mock(UserService.class);
		subscriptionService = mock(SubscriptionService.class);
		bookRepo = mock(BookRepo.class);
		bookLoanRepo = mock(BookLoanRepo.class);
		fineRepo = mock(FineRepo.class);
		BookLoanMapper bookLoanMapper = mock(BookLoanMapper.class);
		bookLoanService = new BookLoanServiceImpl(
						userService,
						subscriptionService,
						bookRepo,
						bookLoanRepo,
						fineRepo,
						bookLoanMapper);

		User member = User.builder().id(10L).build();
		book = new Book();
		book.setId(20L);
		book.setActive(true);
		book.setAvailableCopies(5);
		subscription = new SubscriptionDTO();
		subscription.setPlanName("Reader");
		subscription.setMaxBookAllowed(8);
		subscription.setMaxCopiesPerBook(2);
		subscription.setMaxDaysPerBook(30);

		when(userService.findById(member.getId())).thenReturn(member);
		when(subscriptionService.getUsersActiveSubscriptions(member.getId()))
						.thenReturn(subscription);
		when(bookRepo.findById(book.getId())).thenReturn(Optional.of(book));
		when(bookLoanRepo.countByUserIdAndStatusIn(
						eq(member.getId()), anyList()))
						.thenReturn(2L);
		when(bookLoanRepo.countByUserIdAndBookIdAndStatusIn(
						eq(member.getId()), eq(book.getId()), anyList()))
						.thenReturn(2L);
		when(bookLoanRepo.countByUserIdAndStatus(
						member.getId(), BookLoanStatus.OVERDUE))
						.thenReturn(0L);
	}

	@Test
	void blocksCheckoutWhenPerTitleCopyAllowanceIsAlreadyUsed()
					throws Exception {
		CheckoutRequest request = new CheckoutRequest();
		request.setBookId(book.getId());

		assertThrows(
						BookException.class,
						() -> bookLoanService.checkoutBookForUser(10L, request));
		verify(bookRepo, never()).save(any(Book.class));
		verify(bookLoanRepo, never()).save(any());
	}

	@Test
	void rejectsMemberInitiatedLoanRenewal() throws Exception {
		BookLoan loan = BookLoan.builder().id(30L).build();
		when(bookLoanRepo.findById(30L)).thenReturn(Optional.of(loan));
		when(userService.getCurrentUser()).thenReturn(
						User.builder().id(10L).role(UserRole.ROLE_USER).build());
		RenewalRequest request = new RenewalRequest();
		request.setBookLoanId(30L);

		assertThrows(
						BookException.class,
						() -> bookLoanService.renewCheckout(request));
		verify(bookLoanRepo, never()).save(any(BookLoan.class));
	}

	@Test
	void markingLoanLostCreatesOutstandingLossFine() throws Exception {
		User member = User.builder().id(10L).build();
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		BookLoan loan = BookLoan.builder()
						.id(40L)
						.user(member)
						.book(book)
						.status(BookLoanStatus.CHECKED_OUT)
						.build();
		when(bookLoanRepo.findById(40L)).thenReturn(Optional.of(loan));
		when(userService.getCurrentUser()).thenReturn(admin);

		CheckinRequest request = new CheckinRequest();
		request.setBookLoanId(40L);
		request.setCondition(BookLoanStatus.LOST);
		request.setFineAmount(500L);

		bookLoanService.checkinBook(request);

		verify(fineRepo).save(argThat((fine) ->
						fine.getBookLoan() == loan
										&& fine.getUser() == member
										&& fine.getType() == FineType.LOSS
										&& fine.getAmount() == 500L
										&& fine.getDueDate().equals(
														LocalDate.now().plusDays(Fine.PAYMENT_DUE_DAYS))
										&& fine.getStatus() == FineStatus.PENDING));
		assertEquals(BookLoanStatus.LOST, loan.getStatus());
		verify(bookRepo, never()).save(any(Book.class));
	}

	@Test
	void markingLoanDamagedCreatesOutstandingDamageFine() throws Exception {
		User member = User.builder().id(10L).build();
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		BookLoan loan = BookLoan.builder()
						.id(41L)
						.user(member)
						.book(book)
						.status(BookLoanStatus.CHECKED_OUT)
						.build();
		when(bookLoanRepo.findById(41L)).thenReturn(Optional.of(loan));
		when(userService.getCurrentUser()).thenReturn(admin);

		CheckinRequest request = new CheckinRequest();
		request.setBookLoanId(41L);
		request.setCondition(BookLoanStatus.DAMAGED);
		request.setFineAmount(100L);

		bookLoanService.checkinBook(request);

		verify(fineRepo).save(argThat((fine) ->
						fine.getType() == FineType.DAMAGE
										&& fine.getAmount() == 100L
										&& fine.getDueDate().equals(
														LocalDate.now().plusDays(Fine.PAYMENT_DUE_DAYS))
										&& fine.getStatus() == FineStatus.PENDING));
		assertEquals(BookLoanStatus.DAMAGED, loan.getStatus());
		verify(bookRepo, never()).save(any(Book.class));
	}

	@Test
	void rejectsLostOrDamagedCheckinWithoutFineAmount() throws Exception {
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		BookLoan loan = BookLoan.builder()
						.id(42L)
						.user(User.builder().id(10L).build())
						.book(book)
						.status(BookLoanStatus.CHECKED_OUT)
						.build();
		when(bookLoanRepo.findById(42L)).thenReturn(Optional.of(loan));
		when(userService.getCurrentUser()).thenReturn(admin);
		CheckinRequest request = new CheckinRequest();
		request.setBookLoanId(42L);
		request.setCondition(BookLoanStatus.LOST);

		assertThrows(BookException.class, () -> bookLoanService.checkinBook(request));
		verify(fineRepo, never()).save(any(Fine.class));
	}
}
