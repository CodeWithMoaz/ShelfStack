package com.moaz.service;

import com.moaz.domain.BookLoanStatus;
import com.moaz.payload.dto.BookLoanDTO;
import com.moaz.payload.request.BookLoanSearchRequest;
import com.moaz.payload.request.CheckinRequest;
import com.moaz.payload.request.CheckoutRequest;
import com.moaz.payload.request.RenewalRequest;
import com.moaz.payload.response.PageResponse;

public interface BookLoanService {

	BookLoanDTO checkoutBook(CheckoutRequest checkoutRequest) throws Exception;

	BookLoanDTO checkoutBookForUser(Long userId, CheckoutRequest checkoutRequest) throws Exception;

	BookLoanDTO checkoutReservedBookForUser(Long userId, CheckoutRequest checkoutRequest) throws Exception;

	BookLoanDTO checkinBook(CheckinRequest checkinRequest) throws Exception;

	BookLoanDTO renewCheckout(RenewalRequest renewalRequest) throws Exception;

	PageResponse<BookLoanDTO> getMyBookLoans(
					BookLoanStatus status, int page, int size) throws Exception;

	PageResponse<BookLoanDTO> getBookLoans(BookLoanSearchRequest request) throws Exception;

	int updateOverdueBookLoan();

}
