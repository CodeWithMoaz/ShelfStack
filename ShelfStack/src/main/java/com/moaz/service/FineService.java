package com.moaz.service;

import com.moaz.domain.FineStatus;
import com.moaz.domain.FineType;
import com.moaz.payload.dto.FineDTO;
import com.moaz.payload.request.CreateFineRequest;
import com.moaz.payload.request.WaiveFineRequest;
import com.moaz.payload.response.PageResponse;

import java.util.List;

public interface FineService {

	FineDTO createFine(CreateFineRequest createFineRequest) throws Exception;

	FineDTO payFine(Long fineId) throws Exception;

	void markFineAsPaid(Long fineId, Long amount, String transactionId) throws Exception;

	FineDTO waiveFine(WaiveFineRequest waiveFineRequest) throws Exception;

	List<FineDTO> getMyFines(FineStatus status, FineType type) throws Exception;

	List<FineDTO> getOverdueFines();

	PageResponse<FineDTO> getAllFines(
					FineStatus status,
					FineType type,
					Long userId,
					int page,
					int size);

}
