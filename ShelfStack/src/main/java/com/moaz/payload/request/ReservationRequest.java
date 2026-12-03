package com.moaz.payload.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ReservationRequest {

	@NotNull(message = "Book ID is mandatory!")
	private Long bookId;

	@Min(value = 1, message = "At least one copy must be reserved.")
	@Builder.Default
	private Integer quantity = 1;

	private String notes;
}
