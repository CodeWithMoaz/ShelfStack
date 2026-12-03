package com.moaz.payload.dto;

import com.moaz.domain.ReservationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ReservationDTO {

	private Long id;
	private Long userId;
	private String userName;
	private String userEmail;

	private Long bookId;
	private String bookTitle;
	private String bookIsbn;
	private String bookAuthor;
	private String bookCoverImage;
	private Boolean isBookAvailable;
	private Integer availableCopies;
	private Integer quantity;

	private ReservationStatus status;
	private LocalDateTime reservedAt;
	private LocalDateTime availableAt;
	private LocalDateTime availableUntil;
	private LocalDateTime fulfilledAt;
	private LocalDateTime cancelledAt;
	private Integer queuePosition;
	private Boolean notificationSent;
	private String notes;

	private LocalDateTime createdAt;
	private LocalDateTime updatedAt;

	private boolean isExpired;
	private boolean canBeCancelled;
	private Long hoursUntilExpiry;

}
