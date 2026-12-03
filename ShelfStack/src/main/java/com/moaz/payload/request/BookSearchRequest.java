package com.moaz.payload.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BookSearchRequest {

	private String searchTerm;
	private Long genreId;
	private Boolean availableOnly;
	private Boolean checkedOutOnly = false;
	private Boolean active = true;
	private Integer page = 0;
	private Integer size = 20;
	private String sortBy="createdAt";
	private String sortDirection="DESC";
}
