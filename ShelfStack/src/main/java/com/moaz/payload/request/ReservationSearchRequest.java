package com.moaz.payload.request;

import com.moaz.domain.ReservationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ReservationSearchRequest {

	private Long userId;

	private Long bookId;

	private ReservationStatus status;

	private List<ReservationStatus> statuses;

	private String searchTerm;

	private Boolean activeOnly;

	private int page = 0;
	private int size = 20;

	private String sortBy = "reservedAt";
	private String sortDirection = "desc";

}
