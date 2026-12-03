package com.moaz.mapper;

import com.moaz.model.Fine;
import com.moaz.payload.dto.FineDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
@RequiredArgsConstructor
public class FineMapper {

	public FineDTO toDTO(Fine fine) {

		if(fine == null) {
			return null;
		}

		FineDTO dto = new FineDTO();
		dto.setId(fine.getId());

		if (fine.getBookLoan() != null) {

			dto.setBookLoanId(fine.getBookLoan().getId());

			if (fine.getBookLoan().getBook() != null) {

				dto.setBookId(fine.getBookLoan().getBook().getId());
				dto.setBookTitle(fine.getBookLoan().getBook().getTitle());
				dto.setBookAuthor(fine.getBookLoan().getBook().getAuthor());
				dto.setBookCoverImageUrl(
								fine.getBookLoan().getBook().getCoverImageUrl());
				dto.setBookIsbn(fine.getBookLoan().getBook().getIsbn());
			}
		}

		if (fine.getUser() != null) {

			dto.setUserId(fine.getUser().getId());
			dto.setUserName(fine.getUser().getFullName());
			dto.setUserEmail(fine.getUser().getEmail());
		}

		dto.setType(fine.getType());
		dto.setAmount(fine.getAmount());
		dto.setStatus(fine.getStatus());
		dto.setCreatedAt(fine.getCreatedAt());
		LocalDate dueDate = fine.getDueDate();
		if (dueDate == null && fine.getCreatedAt() != null) {
			dueDate = fine.getCreatedAt().toLocalDate()
							.plusDays(Fine.PAYMENT_DUE_DAYS);
		}
		dto.setDueDate(dueDate);
		dto.setReason(fine.getReason());
		dto.setNotes(fine.getNotes());

		if (fine.getWaivedBy() != null) {

			dto.setWaivedByUserId(fine.getWaivedBy().getId());
			dto.setWaivedByUserName(fine.getWaivedBy().getFullName());
		}

		dto.setWaivedAt(fine.getWaivedAt());
		dto.setWaiverReason(fine.getWaiverReason());

		dto.setPaidAt(fine.getPaidAt());
		if (fine.getProcessedBy() != null) {

			dto.setProcessedByUserId(fine.getProcessedBy().getId());
			dto.setProcessedByUserName(fine.getProcessedBy().getFullName());
		}

		dto.setTransactionId(fine.getTransactionId());

		return dto;
	}



}
