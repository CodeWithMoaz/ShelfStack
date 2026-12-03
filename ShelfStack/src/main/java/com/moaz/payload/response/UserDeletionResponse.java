package com.moaz.payload.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserDeletionResponse {

	private String email;
	private long deletedReservations;
	private long deletedLoans;
	private long deletedFines;
	private long deletedPayments;
	private long deletedSubscriptions;
	private long deletedReviews;
	private long deletedWishlistItems;
	private long deletedPasswordResetTokens;
}
