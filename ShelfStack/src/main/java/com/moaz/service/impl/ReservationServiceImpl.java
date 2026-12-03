package com.moaz.service.impl;

import com.moaz.domain.BookLoanStatus;
import com.moaz.domain.ReservationStatus;
import com.moaz.domain.UserRole;
import com.moaz.mapper.ReservationMapper;
import com.moaz.model.Book;
import com.moaz.model.Reservation;
import com.moaz.model.User;
import com.moaz.payload.dto.ReservationDTO;
import com.moaz.payload.dto.SubscriptionDTO;
import com.moaz.payload.request.CheckoutRequest;
import com.moaz.payload.request.ReservationRequest;
import com.moaz.payload.request.ReservationSearchRequest;
import com.moaz.payload.response.PageResponse;
import com.moaz.repo.BookLoanRepo;
import com.moaz.repo.BookRepo;
import com.moaz.repo.ReservationRepo;
import com.moaz.service.BookLoanService;
import com.moaz.service.ReservationService;
import com.moaz.service.SubscriptionService;
import com.moaz.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReservationServiceImpl implements ReservationService {


	private final BookLoanRepo bookLoanRepo;
	private final UserService userService;
	private final BookRepo bookRepo;
	private final ReservationRepo reservationRepo;
	private final ReservationMapper reservationMapper;
	private final BookLoanService bookLoanService;
	private final SubscriptionService subscriptionService;

	@Override
	@Transactional
	public ReservationDTO createReservation(ReservationRequest reservationRequest) throws Exception {

		User user = userService.getCurrentUser();

		return createReservationForUser(reservationRequest, user.getId());
	}

	@Override
	@Transactional
	public ReservationDTO createReservationForUser(ReservationRequest reservationRequest, Long userId) throws Exception {

		User currentUser = userService.getCurrentUser();
		if (!currentUser.getId().equals(userId)
						&& currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new Exception("You can only reserve books for your own account.");
		}

		User user = userService.findById(userId);

		Book book = bookRepo.findById(reservationRequest.getBookId())
						.orElseThrow(() -> new Exception("Book not found"));

		if (!Boolean.TRUE.equals(book.getActive())) {
			throw new Exception("This book is not available in the catalog.");
		}

		int quantity = reservationRequest.getQuantity() == null
						? 1
						: reservationRequest.getQuantity();
		if (quantity < 1) {
			throw new Exception("Reserve at least one copy.");
		}
		if (book.getTotalCopies() == null || quantity > book.getTotalCopies()) {
			throw new Exception("The requested quantity exceeds the library's total copies.");
		}

		SubscriptionDTO subscription =
						subscriptionService.getUsersActiveSubscriptions(userId);
		Integer maxReservationsAllowed = subscription.getMaxReservationsAllowed();
		Integer maxCopiesPerBook = subscription.getMaxCopiesPerBook();
		if (maxReservationsAllowed == null || maxReservationsAllowed < 1) {
			throw new Exception("Your subscription does not allow reservations.");
		}
		if (maxCopiesPerBook == null || maxCopiesPerBook < 1) {
			throw new Exception("Your subscription has an invalid per-book limit.");
		}

		long activeReservations = reservationRepo.sumActiveCopiesByUser(userId);
		if (activeReservations + quantity > maxReservationsAllowed) {
			throw new Exception(
							"Your " + subscription.getPlanName() + " plan allows up to "
											+ maxReservationsAllowed + " reserved copies at a time."
			);
		}

		long activeLoansOfBook = bookLoanRepo.countByUserIdAndBookIdAndStatusIn(
						userId,
						book.getId(),
						List.of(BookLoanStatus.CHECKED_OUT, BookLoanStatus.OVERDUE));
		long reservedCopiesOfBook =
						reservationRepo.sumActiveCopiesByUserAndBook(userId, book.getId());
		if (activeLoansOfBook + reservedCopiesOfBook + quantity > maxCopiesPerBook) {
			throw new Exception(
							"Your " + subscription.getPlanName() + " plan allows up to "
											+ maxCopiesPerBook + " copies of this title across active loans and reservations."
			);
		}

		Reservation reservation = new Reservation();
		reservation.setUser(user);
		reservation.setBook(book);
		reservation.setQuantity(quantity);
		reservation.setStatus(ReservationStatus.PENDING);
		reservation.setReservedAt(LocalDateTime.now());
		reservation.setNotificationSent(false);
		reservation.setNotes(reservationRequest.getNotes());

		long pendingCount = reservationRepo.countPendingReservationsByBook(
					book.getId());

		reservation.setQueuePosition((int) pendingCount + 1);

		Reservation savedReservation = reservationRepo.save(reservation);

		return reservationMapper.toDTO(savedReservation);

	}

	@Override
	@Transactional
	public ReservationDTO cancelReservation(Long reservationId) throws Exception {

		Reservation reservation = reservationRepo.findByIdForUpdate(reservationId)
						.orElseThrow(() -> new Exception("Reservation not found!"));

		User currentUser = userService.getCurrentUser();

		if (!reservation.getUser().getId().equals(currentUser.getId())
						&& currentUser.getRole() != UserRole.ROLE_ADMIN) {

			throw new Exception("You can only cancel your own reservations");
		}

		if (!reservation.canBeCancelled()) {

			throw new Exception("Reservation can not be cancelled");
		}

		if (reservation.getStatus() == ReservationStatus.AVAILABLE) {
			releaseReservedCopies(reservation);
		}
		reservation.setStatus(ReservationStatus.CANCELLED);
		reservation.setCancelledAt(LocalDateTime.now());

		Reservation savedReservation = reservationRepo.save(reservation);

		//updateQueuePositions(reservation.getBook().getId());

		return reservationMapper.toDTO(savedReservation);
	}

	@Override
	@Transactional
	public ReservationDTO fulfillReservation(Long reservationId) throws Exception {

		User currentUser = userService.getCurrentUser();
		if (currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new Exception("Only an administrator can approve a reservation.");
		}

		Reservation reservation = reservationRepo.findByIdForUpdate(reservationId)
						.orElseThrow(() -> new Exception("Reservation not found!"));

		if (reservation.getStatus() != ReservationStatus.PENDING) {
			throw new Exception("Only pending reservations can be marked ready for pickup.");
		}
		int quantity = reservation.getQuantity() == null ? 1 : reservation.getQuantity();
		int availableCopies = reservation.getBook().getAvailableCopies() == null
						? 0
						: reservation.getBook().getAvailableCopies();
		if (availableCopies < quantity) {

			throw new Exception(
							"Reservation requires " + quantity + " copies, but only "
											+ availableCopies + " are available."
			);
		}

		Book book = reservation.getBook();
		book.setAvailableCopies(availableCopies - quantity);
		bookRepo.save(book);

		LocalDateTime availableAt = LocalDateTime.now();
		reservation.setStatus(ReservationStatus.AVAILABLE);
		reservation.setAvailableAt(availableAt);
		reservation.setAvailableUntil(availableAt.plusDays(3));
		Reservation savedReservation = reservationRepo.save(reservation);

		return reservationMapper.toDTO(savedReservation);
	}

	@Override
	@Transactional
	public ReservationDTO pickupReservation(Long reservationId) throws Exception {
		User currentUser = userService.getCurrentUser();
		if (currentUser.getRole() != UserRole.ROLE_ADMIN) {
			throw new Exception("Only an administrator can record a reservation pickup.");
		}

		Reservation reservation = reservationRepo.findByIdForUpdate(reservationId)
						.orElseThrow(() -> new Exception("Reservation not found!"));
		if (reservation.getStatus() != ReservationStatus.AVAILABLE) {
			throw new Exception("Only ready reservations can be picked up.");
		}
		if (reservation.hasExpired()) {
			throw new Exception("The pickup window has expired. The copies are being returned to the shelf.");
		}

		int quantity = reservation.getQuantity() == null ? 1 : reservation.getQuantity();
		CheckoutRequest request = new CheckoutRequest();
		request.setBookId(reservation.getBook().getId());
		request.setNotes("Loan started when the member picked up their reservation.");

		for (int copy = 0; copy < quantity; copy++) {
			bookLoanService.checkoutReservedBookForUser(
							reservation.getUser().getId(), request);
		}

		reservation.setStatus(ReservationStatus.FULFILLED);
		reservation.setFulfilledAt(LocalDateTime.now());
		return reservationMapper.toDTO(reservationRepo.save(reservation));
	}

	@Scheduled(fixedDelayString = "${shelfstack.reservations.expiry-check-ms:60000}")
	@Transactional
	public void expireReadyReservations() {
		List<Reservation> expiredReservations = reservationRepo.findExpiredReservations(
						ReservationStatus.AVAILABLE, LocalDateTime.now());
		expiredReservations.forEach((reservation) -> {
			releaseReservedCopies(reservation);
			reservation.setStatus(ReservationStatus.EXPIRED);
			reservationRepo.save(reservation);
		});
	}

	private void releaseReservedCopies(Reservation reservation) {
		Book book = reservation.getBook();
		int availableCopies = book.getAvailableCopies() == null
						? 0
						: book.getAvailableCopies();
		int quantity = reservation.getQuantity() == null
						? 1
						: reservation.getQuantity();
		book.setAvailableCopies(availableCopies + quantity);
		bookRepo.save(book);
	}

	@Override
	public PageResponse<ReservationDTO> getMyReservations(ReservationSearchRequest searchRequest) throws Exception {

		User user = userService.getCurrentUser();
		searchRequest.setUserId(user.getId());

		return searchReservations(searchRequest);
	}

	@Override
	public PageResponse<ReservationDTO> searchReservations(ReservationSearchRequest searchRequest) {

		Pageable pageable = createPageable(searchRequest);
		List<ReservationStatus> statuses = searchRequest.getStatuses();
		String searchTerm = searchRequest.getSearchTerm() == null
						? ""
						: searchRequest.getSearchTerm().trim();

		Page<Reservation> reservationPage;
		if (statuses != null && !statuses.isEmpty() && !searchTerm.isEmpty()) {
			reservationPage = reservationRepo.searchByStatusesAndTerm(
							statuses, searchTerm, pageable);
		} else if (statuses != null && !statuses.isEmpty()) {
			reservationPage = reservationRepo.findByStatusIn(statuses, pageable);
		} else if (!searchTerm.isEmpty()) {
			reservationPage = reservationRepo.searchByTerm(searchTerm, pageable);
		} else {
			reservationPage = reservationRepo.searchReservationsWithFilters(
							searchRequest.getUserId(),
							searchRequest.getBookId(),
							searchRequest.getStatus(),
							searchRequest.getActiveOnly() != null
											? searchRequest.getActiveOnly() : false,
							pageable);
		}

		return buildPageResponse(reservationPage);
	}

	private PageResponse<ReservationDTO> buildPageResponse(Page<Reservation> reservationPage) {

		List<ReservationDTO> dtos = reservationPage.getContent().stream()
						.map(reservationMapper::toDTO)
						.toList();

		PageResponse<ReservationDTO> response = new PageResponse<>();
		response.setContent(dtos);
		response.setPageNumber(reservationPage.getNumber());
		response.setPageSize(reservationPage.getSize());
		response.setTotalPages(reservationPage.getTotalPages());
		response.setTotalElements(reservationPage.getTotalElements());
		response.setLast(reservationPage.isLast());

		return response;

	}

	private Pageable createPageable(ReservationSearchRequest searchRequest) {

		Sort sort = "ASC".equalsIgnoreCase(searchRequest.getSortDirection())
						? Sort.by(searchRequest.getSortBy()).ascending()
						: Sort.by(searchRequest.getSortBy()).descending();

		return PageRequest.of(searchRequest.getPage(), searchRequest.getSize(),
						sort);
	}
}
