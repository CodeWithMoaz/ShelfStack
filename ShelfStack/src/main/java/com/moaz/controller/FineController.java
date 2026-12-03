package com.moaz.controller;

import com.moaz.domain.FineStatus;
import com.moaz.domain.FineType;
import com.moaz.payload.dto.FineDTO;
import com.moaz.payload.request.CreateFineRequest;
import com.moaz.payload.request.WaiveFineRequest;
import com.moaz.payload.response.PageResponse;
import com.moaz.service.FineService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/fines")
public class FineController {

	private final FineService finesService;

	@PostMapping
	public ResponseEntity<?> createFine(
					@Valid @RequestBody CreateFineRequest fineRequest) throws Exception {

		FineDTO fineDTO = finesService.createFine(fineRequest);

		return ResponseEntity.ok(fineDTO);
	}

	@PostMapping("/{id}/pay")
	public ResponseEntity<FineDTO> payFine(@PathVariable Long id) throws Exception {
		return ResponseEntity.ok(finesService.payFine(id));
	}

	@PostMapping("/waive")
	public ResponseEntity<?> waiveFine(
					@Valid @RequestBody WaiveFineRequest waiveFineRequest) throws Exception {

		FineDTO fineDTO =	finesService.waiveFine(waiveFineRequest);

		return ResponseEntity.ok(fineDTO);
	}

	@GetMapping("/my")
	public ResponseEntity<?> getMayFine(
					@RequestParam(required = false) FineStatus status,
					@RequestParam(required = false) FineType type) throws Exception {

		List<FineDTO> fines =	finesService.getMyFines(status, type);

		return ResponseEntity.ok(fines);
	}

	@GetMapping("/admin/overdue")
	public ResponseEntity<List<FineDTO>> getOverdueFines() {
		return ResponseEntity.ok(finesService.getOverdueFines());
	}

	@GetMapping
	public ResponseEntity<?> getAllFine(
					@RequestParam(required = false) FineStatus status,
					@RequestParam(required = false) FineType type,
					@RequestParam(required = false) Long userId,
					@RequestParam(defaultValue = "0") int page,
					@RequestParam(defaultValue = "20") int size ) throws Exception {

		PageResponse<FineDTO> fines =	finesService.getAllFines(
						status, type, userId, page, size);

		return ResponseEntity.ok(fines);
	}
}
