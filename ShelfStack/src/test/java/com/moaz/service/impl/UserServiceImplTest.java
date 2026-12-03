package com.moaz.service.impl;

import com.moaz.domain.BookLoanStatus;
import com.moaz.domain.UserRole;
import com.moaz.model.Book;
import com.moaz.model.BookLoan;
import com.moaz.model.User;
import com.moaz.repo.BookLoanRepo;
import com.moaz.repo.BookRepo;
import com.moaz.repo.BookReviewRepo;
import com.moaz.repo.FineRepo;
import com.moaz.repo.PasswordResetTokenRepo;
import com.moaz.repo.PaymentRepo;
import com.moaz.repo.ReservationRepo;
import com.moaz.repo.SubscriptionRepo;
import com.moaz.repo.UserRepo;
import com.moaz.repo.WishlistRepo;
import com.moaz.service.ProfileImageValidator;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UserServiceImplTest {

	private UserRepo userRepo;
	private ProfileImageValidator profileImageValidator;
	private BookLoanRepo bookLoanRepo;
	private BookRepo bookRepo;
	private ReservationRepo reservationRepo;
	private FineRepo fineRepo;
	private PaymentRepo paymentRepo;
	private SubscriptionRepo subscriptionRepo;
	private BookReviewRepo bookReviewRepo;
	private WishlistRepo wishlistRepo;
	private PasswordResetTokenRepo passwordResetTokenRepo;
	private UserServiceImpl userService;

	@BeforeEach
	void setUp() {
		userRepo = mock(UserRepo.class);
		profileImageValidator = mock(ProfileImageValidator.class);
		bookLoanRepo = mock(BookLoanRepo.class);
		bookRepo = mock(BookRepo.class);
		reservationRepo = mock(ReservationRepo.class);
		fineRepo = mock(FineRepo.class);
		paymentRepo = mock(PaymentRepo.class);
		subscriptionRepo = mock(SubscriptionRepo.class);
		bookReviewRepo = mock(BookReviewRepo.class);
		wishlistRepo = mock(WishlistRepo.class);
		passwordResetTokenRepo = mock(PasswordResetTokenRepo.class);
		userService = new UserServiceImpl(
						userRepo,
						profileImageValidator,
						bookLoanRepo,
						bookRepo,
						reservationRepo,
						fineRepo,
						paymentRepo,
						subscriptionRepo,
						bookReviewRepo,
						wishlistRepo,
						passwordResetTokenRepo);

		SecurityContextHolder.getContext().setAuthentication(
						new UsernamePasswordAuthenticationToken(
										"admin@shelfstack.test", "token"));
	}

	@AfterEach
	void clearSecurityContext() {
		SecurityContextHolder.clearContext();
	}

	@Test
	void deletesMemberAndRelatedDataAndRestoresActiveLoanCopies()
					throws Exception {
		User admin = User.builder().id(1L).role(UserRole.ROLE_ADMIN).build();
		User member = User.builder()
						.id(2L)
						.email("member@shelfstack.test")
						.role(UserRole.ROLE_USER)
						.build();
		Book book = new Book();
		book.setId(20L);
		book.setAvailableCopies(0);
		book.setTotalCopies(2);
		BookLoan activeLoan = BookLoan.builder()
						.id(30L)
						.user(member)
						.book(book)
						.status(BookLoanStatus.OVERDUE)
						.build();
		when(userRepo.findByEmail("admin@shelfstack.test")).thenReturn(admin);
		when(userRepo.findById(member.getId())).thenReturn(Optional.of(member));
		when(bookLoanRepo.findAllByUser_Id(member.getId()))
						.thenReturn(List.of(activeLoan));
		when(reservationRepo.deleteByUser_Id(member.getId())).thenReturn(1L);
		when(bookReviewRepo.deleteByUser_Id(member.getId())).thenReturn(2L);
		when(wishlistRepo.deleteByUser_Id(member.getId())).thenReturn(3L);
		when(passwordResetTokenRepo.deleteByUser_Id(member.getId())).thenReturn(1L);
		when(paymentRepo.deleteAllForUser(member.getId())).thenReturn(1);
		when(fineRepo.deleteAllForUser(member.getId())).thenReturn(1);
		when(subscriptionRepo.deleteByUser_Id(member.getId())).thenReturn(1L);
		when(bookLoanRepo.deleteByUser_Id(member.getId())).thenReturn(1L);
		when(bookRepo.save(any(Book.class))).thenAnswer(
						invocation -> invocation.getArgument(0));

		var result = userService.deleteUser(member.getId());

		assertEquals("member@shelfstack.test", result.getEmail());
		assertEquals(1L, result.getDeletedLoans());
		assertEquals(1L, result.getDeletedReservations());
		assertEquals(1L, result.getDeletedFines());
		assertEquals(1L, result.getDeletedPayments());
		assertEquals(1L, result.getDeletedSubscriptions());
		assertEquals(2L, result.getDeletedReviews());
		assertEquals(3L, result.getDeletedWishlistItems());
		assertEquals(1L, result.getDeletedPasswordResetTokens());
		assertEquals(1, book.getAvailableCopies());
		verify(userRepo).delete(member);
	}

	@Test
	void refusesToDeleteAdministratorAccountsForRegularAdmins() throws Exception {
		User admin = User.builder()
						.id(1L)
						.email("admin@shelfstack.test")
						.role(UserRole.ROLE_ADMIN)
						.build();
		User otherAdmin = User.builder()
						.id(2L)
						.email("other-admin@shelfstack.test")
						.role(UserRole.ROLE_ADMIN)
						.build();
		when(userRepo.findByEmail("admin@shelfstack.test")).thenReturn(admin);
		when(userRepo.findById(otherAdmin.getId()))
						.thenReturn(Optional.of(otherAdmin));

		org.junit.jupiter.api.Assertions.assertThrows(
						Exception.class,
						() -> userService.deleteUser(otherAdmin.getId()));

		verify(userRepo, never()).delete(any(User.class));
		verify(bookLoanRepo, never()).findAllByUser_Id(any());
	}

	@Test
	void superAdminCanDeleteAnotherAdministrator() throws Exception {
		User superAdmin = User.builder()
						.id(1L)
						.email("admin@gmail.com")
						.role(UserRole.ROLE_ADMIN)
						.build();
		User otherAdmin = User.builder()
						.id(2L)
						.email("other-admin@shelfstack.test")
						.role(UserRole.ROLE_ADMIN)
						.build();
		SecurityContextHolder.getContext().setAuthentication(
						new UsernamePasswordAuthenticationToken(
										"admin@gmail.com", "token"));
		when(userRepo.findByEmail("admin@gmail.com")).thenReturn(superAdmin);
		when(userRepo.findById(otherAdmin.getId()))
						.thenReturn(Optional.of(otherAdmin));
		when(bookLoanRepo.findAllByUser_Id(otherAdmin.getId()))
						.thenReturn(List.of());

		var result = userService.deleteUser(otherAdmin.getId());

		assertEquals("other-admin@shelfstack.test", result.getEmail());
		verify(userRepo).delete(otherAdmin);
	}

	@Test
	void administratorCanBlockAndUnblockMemberAccounts() throws Exception {
		User admin = User.builder()
						.id(1L)
						.email("admin@shelfstack.test")
						.role(UserRole.ROLE_ADMIN)
						.build();
		User member = User.builder()
						.id(2L)
						.email("member@shelfstack.test")
						.role(UserRole.ROLE_USER)
						.build();
		when(userRepo.findByEmail("admin@shelfstack.test")).thenReturn(admin);
		when(userRepo.findById(member.getId())).thenReturn(Optional.of(member));
		when(userRepo.save(member)).thenReturn(member);

		var blockedMember = userService.setUserBlocked(member.getId(), true);
		assertTrue(blockedMember.isBlocked());

		var unblockedMember = userService.setUserBlocked(member.getId(), false);
		org.junit.jupiter.api.Assertions.assertFalse(unblockedMember.isBlocked());
		verify(userRepo, times(2)).save(member);
	}

	@Test
	void regularAdministratorCannotBlockAnotherAdministrator() throws Exception {
		User admin = User.builder()
						.id(1L)
						.email("admin@shelfstack.test")
						.role(UserRole.ROLE_ADMIN)
						.build();
		User otherAdmin = User.builder()
						.id(2L)
						.email("other-admin@shelfstack.test")
						.role(UserRole.ROLE_ADMIN)
						.build();
		when(userRepo.findByEmail("admin@shelfstack.test")).thenReturn(admin);
		when(userRepo.findById(otherAdmin.getId()))
						.thenReturn(Optional.of(otherAdmin));

		org.junit.jupiter.api.Assertions.assertThrows(
						Exception.class,
						() -> userService.setUserBlocked(otherAdmin.getId(), true));

		verify(userRepo, never()).save(any(User.class));
	}
}
