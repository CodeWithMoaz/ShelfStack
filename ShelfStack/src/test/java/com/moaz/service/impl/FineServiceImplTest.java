package com.moaz.service.impl;

import com.moaz.domain.FineStatus;
import com.moaz.domain.FineType;
import com.moaz.model.BookLoan;
import com.moaz.model.Fine;
import com.moaz.model.User;
import com.moaz.payload.dto.FineDTO;
import com.moaz.payload.request.CreateFineRequest;
import com.moaz.repo.BookLoanRepo;
import com.moaz.repo.FineRepo;
import com.moaz.service.UserService;
import com.moaz.mapper.FineMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class FineServiceImplTest {

	@Test
	void createsFineWithSevenDayDueDateAndRequestedAmount() throws Exception {
		BookLoanRepo bookLoanRepo = mock(BookLoanRepo.class);
		FineRepo fineRepo = mock(FineRepo.class);
		FineMapper fineMapper = mock(FineMapper.class);
		UserService userService = mock(UserService.class);
		BookLoan loan = BookLoan.builder()
						.user(User.builder().id(12L).build())
						.build();
		when(bookLoanRepo.findById(34L)).thenReturn(Optional.of(loan));
		when(fineRepo.save(any(Fine.class))).thenAnswer(invocation -> invocation.getArgument(0));

		FineServiceImpl fineService = new FineServiceImpl(
						bookLoanRepo,
						fineRepo,
						fineMapper,
						userService);
		CreateFineRequest request = CreateFineRequest.builder()
						.bookLoanId(34L)
						.type(FineType.LOSS)
						.amount(500L)
						.build();

		fineService.createFine(request);

		ArgumentCaptor<Fine> fineCaptor = ArgumentCaptor.forClass(Fine.class);
		verify(fineRepo).save(fineCaptor.capture());
		assertEquals(500L, fineCaptor.getValue().getAmount());
		assertEquals(
						LocalDate.now().plusDays(Fine.PAYMENT_DUE_DAYS),
						fineCaptor.getValue().getDueDate());
	}

	@Test
	void payFineImmediatelyMarksOwnedFinePaid() throws Exception {
		FineRepo fineRepo = mock(FineRepo.class);
		UserService userService = mock(UserService.class);
		FineMapper fineMapper = mock(FineMapper.class);
		User member = User.builder().id(12L).build();
		Fine fine = Fine.builder()
						.id(34L)
						.user(member)
						.amount(500L)
						.status(FineStatus.PENDING)
						.build();
		when(fineRepo.findById(34L)).thenReturn(Optional.of(fine));
		when(userService.getCurrentUser()).thenReturn(member);
		when(fineRepo.save(any(Fine.class))).thenAnswer(invocation -> invocation.getArgument(0));
		when(fineMapper.toDTO(fine))
						.thenReturn(FineDTO.builder().status(FineStatus.PAID).build());

		FineServiceImpl fineService = new FineServiceImpl(
						mock(BookLoanRepo.class),
						fineRepo,
						fineMapper,
						userService);

		FineDTO result = fineService.payFine(34L);

		assertEquals(FineStatus.PAID, result.getStatus());
		assertEquals(FineStatus.PAID, fine.getStatus());
		assertNotNull(fine.getPaidAt());
		assertTrue(fine.getTransactionId().startsWith("SIMULATED-"));
	}

	@Test
	void rejectsPayingAnotherMembersFine() throws Exception {
		FineRepo fineRepo = mock(FineRepo.class);
		UserService userService = mock(UserService.class);
		User fineOwner = User.builder().id(12L).build();
		User currentUser = User.builder().id(13L).build();
		when(fineRepo.findById(34L)).thenReturn(Optional.of(
						Fine.builder()
										.id(34L)
										.user(fineOwner)
										.amount(500L)
										.status(FineStatus.PENDING)
										.build()));
		when(userService.getCurrentUser()).thenReturn(currentUser);
		FineServiceImpl fineService = new FineServiceImpl(
						mock(BookLoanRepo.class),
						fineRepo,
						mock(FineMapper.class),
						userService);

		assertThrows(AccessDeniedException.class, () -> fineService.payFine(34L));
		verify(fineRepo, never()).save(any(Fine.class));
	}
}
