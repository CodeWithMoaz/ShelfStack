package com.moaz.service;

import com.moaz.payload.dto.BookReviewDTO;
import com.moaz.payload.request.CreateReviewRequest;
import com.moaz.payload.request.UpdateReviewRequest;
import com.moaz.payload.response.PageResponse;
import org.springframework.data.domain.PageRequest;

public interface BookReviewService {

	BookReviewDTO createReview(CreateReviewRequest request) throws Exception;

	BookReviewDTO updateReview(Long reviewId, UpdateReviewRequest request) throws Exception;

	void deleteReview(Long reviewId) throws Exception;

	PageResponse<BookReviewDTO> getReviewsByBookId(Long id, int page, int size) throws Exception;
}
