package com.moaz.service.impl;

import com.moaz.domain.FineStatus;
import com.moaz.domain.FineType;
import com.moaz.mapper.FineMapper;
import com.moaz.model.BookLoan;
import com.moaz.model.Fine;
import com.moaz.model.User;
import com.moaz.payload.dto.FineDTO;
import com.moaz.payload.request.CreateFineRequest;
import com.moaz.payload.request.WaiveFineRequest;
import com.moaz.payload.response.PageResponse;
import com.moaz.repo.BookLoanRepo;
import com.moaz.repo.FineRepo;
import com.moaz.service.FineService;
import com.moaz.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FineServiceImpl implements FineService {
	private final BookLoanRepo bookLoanRepo;
	private final FineRepo fineRepo;
	private final FineMapper fineMapper;
	private final UserService userService;

	@Override
	public FineDTO createFine(CreateFineRequest createFineRequest) throws Exception {

		BookLoan bookLoan = bookLoanRepo.findById(createFineRequest.getBookLoanId())
						.orElseThrow(() -> new Exception("Book Loan doesn't exist"));

		Fine fine = Fine.builder()
						.bookLoan(bookLoan)
						.user(bookLoan.getUser())
						.type(createFineRequest.getType())
						.amount(createFineRequest.getAmount())
						.dueDate(LocalDate.now().plusDays(Fine.PAYMENT_DUE_DAYS))
						.status(FineStatus.PENDING)
						.reason(createFineRequest.getReason())
						.notes(createFineRequest.getNotes())
						.build();

		Fine savedFine = fineRepo.save(fine);

		return fineMapper.toDTO(savedFine);

	}

	@Override
	public FineDTO payFine(Long fineId) throws Exception {
		Fine fine = fineRepo.findById(fineId)
						.orElseThrow(() -> new Exception("Fine doesn't exist"));

		if (fine.getStatus() == FineStatus.PAID) {
			throw new Exception("Fine is already paid");
		}
		if (fine.getStatus() == FineStatus.WAIVED) {
			throw new Exception("Fine waived");
		}

		User user = userService.getCurrentUser();
		if (fine.getUser() == null
						|| !fine.getUser().getId().equals(user.getId())) {
			throw new AccessDeniedException("You can only pay your own fines.");
		}

		fine.applyPayment(fine.getAmount());
		fine.setTransactionId("SIMULATED-" + UUID.randomUUID());
		return fineMapper.toDTO(fineRepo.save(fine));
	}

	@Override
	public void markFineAsPaid(Long fineId, Long amount, String transactionId) throws Exception {

		Fine fine = fineRepo.findById(fineId)
						.orElseThrow(() -> new Exception("Fine not found with id: " + fineId));

		fine.applyPayment(amount);
		fine.setTransactionId(transactionId);
		fine.setStatus(FineStatus.PAID);
		fine.setUpdatedAt(LocalDateTime.now());

		fineRepo.save(fine);

	}

	@Override
	public FineDTO waiveFine(WaiveFineRequest waiveFineRequest) throws Exception {

		Fine fine = fineRepo.findById(waiveFineRequest.getFineId())
						.orElseThrow(() -> new Exception("Fine not found with id"));

		if (fine.getStatus().equals(FineStatus.WAIVED)) {
			throw new Exception("Fine is already waived");
		}

		if (fine.getStatus().equals(FineStatus.PAID)) {
			throw new Exception("Fine is already paid");
		}

		User currentAdmin = userService.getCurrentUser();
		fine.waive(currentAdmin, waiveFineRequest.getReason());

		Fine savedFine = fineRepo.save(fine);

		return fineMapper.toDTO(savedFine);

	}

	@Override
	public List<FineDTO> getMyFines(FineStatus status, FineType type) throws Exception {

		User currentUser = userService.getCurrentUser();
		List<Fine> fines;

		if (status != null && type != null) {

			fines = fineRepo.findByUserId(currentUser.getId()).stream()
							.filter(f -> f.getStatus() == status && f.getType() == type)
							.collect(Collectors.toList());

		} else if (status != null) {

			fines = fineRepo.findByUserId(currentUser.getId()).stream()
							.filter(f -> f.getStatus() == status)
							.collect(Collectors.toList());

		} else if (type != null) {

			fines = fineRepo.findByUserIdAndType(currentUser.getId(), type);

		} else {

			fines = fineRepo.findByUserId(currentUser.getId());
		}

		return fines
						.stream()
						.map(fineMapper::toDTO)
						.collect(Collectors.toList());
	}

	@Override
	public List<FineDTO> getOverdueFines() {
		LocalDate today = LocalDate.now();
		LocalDateTime legacyDueCutoff = today.minusDays(Fine.PAYMENT_DUE_DAYS)
						.atStartOfDay();
		return fineRepo.findOverdueFines(
						List.of(FineStatus.PENDING, FineStatus.PARTIALLY_PAID),
						today,
						legacyDueCutoff)
						.stream()
						.map(fineMapper::toDTO)
						.collect(Collectors.toList());
	}

	@Override
	public PageResponse<FineDTO> getAllFines(FineStatus status, FineType type, Long userId, int page, int size) {

		Pageable pageable = PageRequest.of(
						page,
						size,
						Sort.by("createdAt").descending());

		Page<Fine> finePage = fineRepo.findAllWithFilters(
						userId,
						status,
						type,
						pageable);

		return convertToPageResponse(finePage);
	}

	private PageResponse<FineDTO> convertToPageResponse(Page<Fine> finePage) {

		List<FineDTO> fineDTOs = finePage.getContent()
						.stream()
						.map(fineMapper::toDTO)
						.collect(Collectors.toList());

		return new PageResponse<>(
						fineDTOs,
						finePage.getNumber(),
						finePage.getSize(),
						finePage.getTotalElements(),
						finePage.getTotalPages(),
						finePage.isLast(),
						finePage.isFirst(),
						finePage.isEmpty()
		);
	}

}
