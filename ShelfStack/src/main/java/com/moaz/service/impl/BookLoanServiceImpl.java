package com.moaz.service.impl;

import com.moaz.domain.BookLoanStatus;
import com.moaz.domain.BookLoanType;
import com.moaz.domain.FineStatus;
import com.moaz.domain.FineType;
import com.moaz.domain.UserRole;
import com.moaz.exception.BookException;
import com.moaz.mapper.BookLoanMapper;
import com.moaz.model.Book;
import com.moaz.model.BookLoan;
import com.moaz.model.Fine;
import com.moaz.model.User;
import com.moaz.payload.dto.BookLoanDTO;
import com.moaz.payload.dto.SubscriptionDTO;
import com.moaz.payload.request.BookLoanSearchRequest;
import com.moaz.payload.request.CheckinRequest;
import com.moaz.payload.request.CheckoutRequest;
import com.moaz.payload.request.RenewalRequest;
import com.moaz.payload.response.PageResponse;
import com.moaz.repo.BookLoanRepo;
import com.moaz.repo.FineRepo;
import com.moaz.repo.BookRepo;
import com.moaz.service.BookLoanService;
import com.moaz.service.SubscriptionService;
import com.moaz.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookLoanServiceImpl implements BookLoanService {

	private final UserService userService;
	private final SubscriptionService subscriptionService;
	private final BookRepo bookRepo;
	private final BookLoanRepo bookLoanRepo;
	private final FineRepo fineRepo;
	private final BookLoanMapper bookLoanMapper;

	@Override
	@Transactional
	public BookLoanDTO checkoutBook(CheckoutRequest checkoutRequest) throws Exception {

		User user = userService.getCurrentUser();

		return checkoutBookForUser(user.getId(), checkoutRequest);

	}

	@Override
	@Transactional
	public BookLoanDTO checkoutBookForUser(Long userId, CheckoutRequest checkoutRequest) throws Exception {
		return createCheckout(userId, checkoutRequest, false);
	}

	@Override
	@Transactional
	public BookLoanDTO checkoutReservedBookForUser(
					Long userId, CheckoutRequest checkoutRequest) throws Exception {
		User currentUser = userService.getCurrentUser();
		if (currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new BookException("Only an administrator can record a reservation pickup.");
		}
		return createCheckout(userId, checkoutRequest, true);
	}

	private BookLoanDTO createCheckout(
					Long userId, CheckoutRequest checkoutRequest, boolean reservedCopy)
					throws Exception {
		//* 1 - validate user exist
		User user = userService.findById(userId);

		//* 2 - validate user has active subscription
		SubscriptionDTO subscription =
						subscriptionService.getUsersActiveSubscriptions(userId);

		//* 3 - validate book exists and available
		Book book = bookRepo.findById(checkoutRequest.getBookId())
						.orElseThrow(() -> new BookException("Book not found with ID " + checkoutRequest.getBookId()));

		if (!book.getActive()) {
			throw new BookException("Book is not active.");
		}

		if (!reservedCopy && book.getAvailableCopies() <= 0) {
			throw new BookException("Book has no available copies.");
		}

		//* 4 - check user's active checkout limits
		long activeCheckouts = bookLoanRepo.countByUserIdAndStatusIn(
						userId,
						List.of(BookLoanStatus.CHECKED_OUT, BookLoanStatus.OVERDUE));
		long activeCopiesOfBook = bookLoanRepo.countByUserIdAndBookIdAndStatusIn(
						userId,
						book.getId(),
						List.of(BookLoanStatus.CHECKED_OUT, BookLoanStatus.OVERDUE));
		Integer maxBooksAllowed = subscription.getMaxBookAllowed();
		Integer maxCopiesPerBook = subscription.getMaxCopiesPerBook();

		if (maxBooksAllowed == null || maxBooksAllowed < 1) {
			throw new BookException("Your subscription does not allow book checkouts.");
		}
		if (activeCheckouts >= maxBooksAllowed) {
			throw new BookException(
							"Your " + subscription.getPlanName() + " plan allows up to "
											+ maxBooksAllowed + " active loans. Return a book before checking out another."
			);
		}
		if (maxCopiesPerBook == null || maxCopiesPerBook < 1) {
			throw new BookException("Your subscription has an invalid per-book limit.");
		}
		if (activeCopiesOfBook >= maxCopiesPerBook) {
			throw new BookException(
							"Your " + subscription.getPlanName() + " plan allows up to "
											+ maxCopiesPerBook + " active copies of this book."
			);
		}

		//* 6 - check for overdue books
		long overdueCount = bookLoanRepo.countByUserIdAndStatus(
						userId, BookLoanStatus.OVERDUE);
		if (overdueCount > 0) {
			throw new BookException("Return your overdue book before checking out another.");
		}

		//* 7 - fine todo

		Integer maxDaysPerBook = subscription.getMaxDaysPerBook();
		if (maxDaysPerBook == null || maxDaysPerBook < 1) {
			throw new BookException("Your subscription has an invalid checkout period.");
		}
		int requestedDays = checkoutRequest.getCheckoutDays() == null
						? maxDaysPerBook
						: checkoutRequest.getCheckoutDays();
		int checkoutDays = Math.min(requestedDays, maxDaysPerBook);

		//* 8 - create book loan
		BookLoan bookLoan = BookLoan.builder()
						.user(user)
						.book(book)
						.type(BookLoanType.CHECKOUT)
						.status(BookLoanStatus.CHECKED_OUT)
						.checkoutDate(LocalDate.now())
						.dueDate(LocalDate.now().plusDays(checkoutDays))
						.renewalCount(0)
						.maxRenewals(2)
						.notes(checkoutRequest.getNotes())
						.isOverdue(false)
						.overdueDays(0)
						.build();

		//* 9 - update book available copies
		if (!reservedCopy) {
			book.setAvailableCopies(book.getAvailableCopies() - 1);
			bookRepo.save(book);
		}

		//* 10 - save book loan
		BookLoan savedBookLoan = bookLoanRepo.save(bookLoan);

		return bookLoanMapper.toDTO(savedBookLoan);

	}

	@Override
	@Transactional
	public BookLoanDTO checkinBook(CheckinRequest checkinRequest) throws Exception {

		//* 1 - validate boo loan exist
		BookLoan bookLoan = bookLoanRepo.findById(checkinRequest.getBookLoanId())
						.orElseThrow(() -> new Exception("BookLoan not found!"));

		//* 2 - check if already returned
		if (!bookLoan.isActive()) {
			throw new BookException("Book loan is not active.");
		}

		User currentUser = userService.getCurrentUser();
		if (currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new BookException("Only an administrator can return a book loan.");
		}

		//* 4 - check status
		BookLoanStatus condition = checkinRequest.getCondition();
		if (condition == null) {
			condition = BookLoanStatus.RETURNED;
		}
		if (condition != BookLoanStatus.RETURNED
						&& condition != BookLoanStatus.DAMAGED
						&& condition != BookLoanStatus.LOST) {
			throw new BookException("Choose a valid return condition.");
		}
		if ((condition == BookLoanStatus.DAMAGED
						|| condition == BookLoanStatus.LOST)
						&& (checkinRequest.getFineAmount() == null
										|| checkinRequest.getFineAmount() <= 0)) {
			throw new BookException(
							"Enter a positive fine amount for a lost or damaged book.");
		}

		bookLoan.setReturnDate(LocalDate.now());
		bookLoan.setStatus(condition);

		bookLoan.setOverdueDays(0);
		bookLoan.setIsOverdue(false);
		bookLoan.setNotes(checkinRequest.getNotes() != null
						? checkinRequest.getNotes()
						: condition == BookLoanStatus.RETURNED
										? "Book returned by administrator."
										: "Book marked as " + condition.name().toLowerCase()
														+ " by administrator.");

		//* 7 - update book availability
		if (condition == BookLoanStatus.RETURNED) {
			Book book = bookLoan.getBook();
			book.setAvailableCopies(book.getAvailableCopies() + 1);
			bookRepo.save(book);

			//* process next reservation - todo
		}

		if (condition == BookLoanStatus.LOST
						|| condition == BookLoanStatus.DAMAGED) {
			FineType fineType = condition == BookLoanStatus.LOST
							? FineType.LOSS
							: FineType.DAMAGE;
			String reason = condition == BookLoanStatus.LOST
							? "Lost book"
							: "Damaged book";
			fineRepo.save(Fine.builder()
							.bookLoan(bookLoan)
							.user(bookLoan.getUser())
							.type(fineType)
							.dueDate(LocalDate.now().plusDays(Fine.PAYMENT_DUE_DAYS))
							.amount(checkinRequest.getFineAmount())
							.status(FineStatus.PENDING)
							.reason(reason)
							.notes(checkinRequest.getNotes())
							.build());
		}

		BookLoan savedBookLoan = bookLoanRepo.save(bookLoan);

		return bookLoanMapper.toDTO(savedBookLoan);

	}

	@Override
	@Transactional
	public BookLoanDTO renewCheckout(RenewalRequest renewalRequest) throws Exception {

		BookLoan bookLoan = bookLoanRepo.findById(renewalRequest.getBookLoanId())
						.orElseThrow(() -> new Exception("Book loan not found!"));

		User currentUser = userService.getCurrentUser();
		if (currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new BookException("Only an administrator can renew a book loan.");
		}
		if (!bookLoan.canRenew()) {
			throw new BookException("Book cannot be renewed.");
		}

		bookLoan.setDueDate(bookLoan.getDueDate().plusDays(renewalRequest.getExtensionDays()));

		bookLoan.setRenewalCount(bookLoan.getRenewalCount() + 1);

		bookLoan.setNotes("Book renewal approved by administrator.");

		BookLoan savedBookLoan = bookLoanRepo.save(bookLoan);

		return bookLoanMapper.toDTO(savedBookLoan);

	}

	@Override
	@Transactional
	public PageResponse<BookLoanDTO> getMyBookLoans(BookLoanStatus status, int page, int size) throws Exception {

		updateOverdueBookLoan();
		User currentUser = userService.getCurrentUser();
		Page<BookLoan> bookLoanPage;

		if (status != null) {

			Pageable pageable = PageRequest.of(
							page, size, Sort.by("dueDate"));
			bookLoanPage = bookLoanRepo.findByStatusAndUser(
							status, currentUser, pageable);
		} else {

			Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt"));
			bookLoanPage = bookLoanRepo.findByUserId(currentUser.getId(), pageable);
		}

		return convertToPageResponse(bookLoanPage);
	}

	@Override
	public PageResponse<BookLoanDTO> getBookLoans(BookLoanSearchRequest searchRequest) throws Exception {

		Pageable pageable = createPageable(
						searchRequest.getPage(),
						searchRequest.getSize(),
						searchRequest.getSortBy(),
						searchRequest.getSortDirection()
		);

		Page<BookLoan> bookLoanPage;
		List<BookLoanStatus> statuses = searchRequest.getStatuses();
		String searchTerm = searchRequest.getSearchTerm() == null
						? ""
						: searchRequest.getSearchTerm().trim();

		if (Boolean.TRUE.equals(searchRequest.getOverdueOnly())) {

			bookLoanPage = bookLoanRepo.findByDueDateBeforeAndStatusIn(
							LocalDate.now(),
							List.of(BookLoanStatus.CHECKED_OUT, BookLoanStatus.OVERDUE),
							pageable);

		} else if (searchRequest.getUserId() != null) {

			bookLoanPage = bookLoanRepo.findByUserId(searchRequest.getUserId(), pageable);

		} else if (searchRequest.getBookId() != null) {

			bookLoanPage = bookLoanRepo.findByBookId(searchRequest.getBookId(),
							pageable);

		} else if (statuses != null && !statuses.isEmpty() && !searchTerm.isEmpty()) {

			bookLoanPage = bookLoanRepo.searchByStatusesAndTerm(
							statuses, searchTerm, pageable);

		} else if (statuses != null && !statuses.isEmpty()) {

			bookLoanPage = bookLoanRepo.findByStatusIn(statuses, pageable);

		} else if (!searchTerm.isEmpty()) {

			bookLoanPage = bookLoanRepo.searchByTerm(searchTerm, pageable);

		} else if (searchRequest.getStatus() != null) {

			bookLoanPage = bookLoanRepo.findByStatus(searchRequest.getStatus(), pageable);

		} else if (searchRequest.getStartDate() != null && searchRequest.getEndDate() != null) {

			bookLoanPage = bookLoanRepo.findBookLoansByDateRange(
							searchRequest.getStartDate(),
							searchRequest.getEndDate(),
							pageable
			);
		} else {

			bookLoanPage = bookLoanRepo.findAll(pageable);
		}

		return convertToPageResponse(bookLoanPage);

	}

	@Override
	@Transactional
	public int updateOverdueBookLoan() {

		Pageable pageable = PageRequest.of(0, 1000);

		Page<BookLoan> overduePage =
						bookLoanRepo.findByDueDateBeforeAndStatusIn(
										LocalDate.now(),
										List.of(BookLoanStatus.CHECKED_OUT, BookLoanStatus.OVERDUE),
										pageable);

		int updateCount = 0;
		for (BookLoan bookLoan : overduePage.getContent()) {

			int overdueDays = calculateOverdueDate(bookLoan.getDueDate(), LocalDate.now());
			if (bookLoan.getStatus() == BookLoanStatus.CHECKED_OUT
							|| !Boolean.TRUE.equals(bookLoan.getIsOverdue())
							|| bookLoan.getOverdueDays() != overdueDays) {
				if (bookLoan.getStatus() == BookLoanStatus.CHECKED_OUT) {
					updateCount++;
				}
				bookLoan.setStatus(BookLoanStatus.OVERDUE);
				bookLoan.setIsOverdue(true);
				bookLoan.setOverdueDays(overdueDays);
				bookLoanRepo.save(bookLoan);
			}
		}

		return updateCount;
	}

	private Pageable createPageable(int page, int size,
	                                String sortBy, String sortDirection) {

		size = Math.min(size, 100);
		size = Math.max(size, 1);

		Sort sort = sortDirection.equalsIgnoreCase("ASC")
						? Sort.by(sortBy).ascending()
						: Sort.by(sortBy).descending();

		return PageRequest.of(page, size, sort);

	}

	private PageResponse<BookLoanDTO> convertToPageResponse(Page<BookLoan> bookLoanPage) {

		List<BookLoanDTO> bookLoanDTOs = bookLoanPage.getContent()
						.stream()
						.map(bookLoanMapper::toDTO)
						.collect(Collectors.toList());

		return new PageResponse<>(
						bookLoanDTOs,
						bookLoanPage.getNumber(),
						bookLoanPage.getSize(),
						bookLoanPage.getTotalElements(),
						bookLoanPage.getTotalPages(),
						bookLoanPage.isLast(),
						bookLoanPage.isFirst(),
						bookLoanPage.isEmpty()
		);
	}

	public int calculateOverdueDate(LocalDate dueDate, LocalDate today) {

		if (today.isBefore(dueDate) || today.isEqual(dueDate)) {

			return 0;
		}

		return (int) ChronoUnit.DAYS.between(dueDate, today);
	}

}
