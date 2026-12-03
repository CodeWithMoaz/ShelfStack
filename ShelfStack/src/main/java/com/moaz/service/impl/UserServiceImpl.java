package com.moaz.service.impl;

import com.moaz.domain.BookLoanStatus;
import com.moaz.domain.UserRole;
import com.moaz.exception.UserException;
import com.moaz.mapper.UserMapper;
import com.moaz.model.Book;
import com.moaz.model.BookLoan;
import com.moaz.model.User;
import com.moaz.payload.dto.UserDTO;
import com.moaz.payload.request.ProfileUpdateRequest;
import com.moaz.payload.response.UserDeletionResponse;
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
import com.moaz.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

	private static final String SUPER_ADMIN_EMAIL = "admin@gmail.com";

	private final UserRepo userRepo;
	private final ProfileImageValidator profileImageValidator;
	private final BookLoanRepo bookLoanRepo;
	private final BookRepo bookRepo;
	private final ReservationRepo reservationRepo;
	private final FineRepo fineRepo;
	private final PaymentRepo paymentRepo;
	private final SubscriptionRepo subscriptionRepo;
	private final BookReviewRepo bookReviewRepo;
	private final WishlistRepo wishlistRepo;
	private final PasswordResetTokenRepo passwordResetTokenRepo;

	@Override
	public User getCurrentUser() throws Exception {

		String email = SecurityContextHolder.getContext().getAuthentication().getName();
		User user = userRepo.findByEmail(email);

		if (user == null) {
			throw new Exception("User not found");
		}
		return user;
	}

	@Override
	public List<UserDTO> getAllUsers() {

		List<User> users = userRepo.findAll();

		return users.stream()
						.map(UserMapper::toDTO)
						.collect(Collectors.toList());
	}

	@Override
	@Transactional
	public UserDeletionResponse deleteUser(Long userId) throws Exception {
		User currentUser = getCurrentUser();
		if (currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new Exception("Only an administrator can delete user accounts.");
		}

		User user = userRepo.findById(userId).orElseThrow(
						() -> new Exception("User not found with ID " + userId));
		if (currentUser.getId().equals(userId)) {
			throw new Exception("You cannot delete your own administrator account.");
		}
		if (user.getRole() == UserRole.ROLE_ADMIN
						&& !SUPER_ADMIN_EMAIL.equalsIgnoreCase(currentUser.getEmail())) {
			throw new Exception(
							"Only admin@gmail.com can delete administrator accounts.");
		}

		List<BookLoan> loans = bookLoanRepo.findAllByUser_Id(userId);
		Map<Long, Book> booksToRestore = new HashMap<>();
		Map<Long, Integer> copiesToRestore = new HashMap<>();
		for (BookLoan loan : loans) {
			if (loan.getStatus() == BookLoanStatus.CHECKED_OUT
							|| loan.getStatus() == BookLoanStatus.OVERDUE) {
				Book book = loan.getBook();
				booksToRestore.put(book.getId(), book);
				copiesToRestore.merge(book.getId(), 1, Integer::sum);
			}
		}
		for (Map.Entry<Long, Integer> entry : copiesToRestore.entrySet()) {
			Book book = booksToRestore.get(entry.getKey());
			int availableCopies = book.getAvailableCopies() == null
							? 0
							: book.getAvailableCopies();
			int totalCopies = book.getTotalCopies() == null
							? availableCopies + entry.getValue()
							: book.getTotalCopies();
			book.setAvailableCopies(Math.min(
							totalCopies, availableCopies + entry.getValue()));
			bookRepo.save(book);
		}

		fineRepo.clearWaivedByUser(userId);
		fineRepo.clearProcessedByUser(userId);
		int deletedFines = fineRepo.deleteAllForUser(userId);
		long deletedReservations = reservationRepo.deleteByUser_Id(userId);
		long deletedReviews = bookReviewRepo.deleteByUser_Id(userId);
		long deletedWishlistItems = wishlistRepo.deleteByUser_Id(userId);
		long deletedPasswordResetTokens =
						passwordResetTokenRepo.deleteByUser_Id(userId);
		int deletedPayments = paymentRepo.deleteAllForUser(userId);
		long deletedSubscriptions = subscriptionRepo.deleteByUser_Id(userId);
		long deletedLoans = bookLoanRepo.deleteByUser_Id(userId);

		userRepo.delete(user);

		return new UserDeletionResponse(
						user.getEmail(),
						deletedReservations,
						deletedLoans,
						deletedFines,
						deletedPayments,
						deletedSubscriptions,
						deletedReviews,
						deletedWishlistItems,
						deletedPasswordResetTokens);
	}

	@Override
	@Transactional
	public UserDTO setUserBlocked(Long userId, boolean blocked) throws Exception {
		User currentUser = getCurrentUser();
		if (currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new Exception("Only an administrator can block user accounts.");
		}

		User user = userRepo.findById(userId).orElseThrow(
						() -> new Exception("User not found with ID " + userId));
		if (currentUser.getId().equals(userId)) {
			throw new Exception("You cannot block your own administrator account.");
		}
		if (user.getRole() == UserRole.ROLE_ADMIN
						&& !SUPER_ADMIN_EMAIL.equalsIgnoreCase(currentUser.getEmail())) {
			throw new Exception(
							"Only admin@gmail.com can block administrator accounts.");
		}

		user.setBlocked(blocked);
		return UserMapper.toDTO(userRepo.save(user));
	}

	@Override
	public UserDTO updateCurrentUser(ProfileUpdateRequest request) throws Exception, UserException {
		User user = getCurrentUser();
		user.setFullName(request.getFullName().trim());
		user.setPhone(request.getPhone() == null ? null : request.getPhone().trim());
		user.setProfileImage(profileImageValidator.validate(request.getProfileImage()));
		return UserMapper.toDTO(userRepo.save(user));
	}

	@Override
	public User findById(Long id) throws Exception {
		return userRepo.findById(id).orElseThrow(
						() -> new Exception("User not found with given ID!"));
	}
}
