package com.moaz.payload.request;

import com.moaz.domain.BookLoanStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class BookLoanSearchRequest {

	private Long userId;
	private Long bookId;
	private BookLoanStatus status;
	private List<BookLoanStatus> statuses;
	private String searchTerm;
	private Boolean overdueOnly;
	private Boolean unpaidFinesOnly;
	private LocalDate startDate;
	private LocalDate endDate;
	private Integer page = 0;
	private Integer size = 20;
	private String sortBy = "createdAt";
	private String sortDirection = "DESC";

}
