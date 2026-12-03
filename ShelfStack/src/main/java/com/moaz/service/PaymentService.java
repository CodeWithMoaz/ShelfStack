package com.moaz.service;

import com.moaz.payload.dto.PaymentDTO;
import com.moaz.payload.request.PaymentInitiateRequest;
import com.moaz.payload.request.PaymentVerifyRequest;
import com.moaz.payload.response.PaymentInitiateResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface PaymentService {

	PaymentInitiateResponse initiatePayment(PaymentInitiateRequest req) throws Exception;

	PaymentDTO verifyPayment(PaymentVerifyRequest req) throws Exception;

	Page<PaymentDTO> getAllPayments(Pageable pageable);

}
