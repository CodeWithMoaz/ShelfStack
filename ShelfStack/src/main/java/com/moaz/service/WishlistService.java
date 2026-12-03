package com.moaz.service;

import com.moaz.payload.dto.WishlistDTO;
import com.moaz.payload.response.PageResponse;

public interface WishlistService {

	WishlistDTO addToWishlist(Long bookId, String notes) throws Exception;

	void removeFromWishlist(Long bookId) throws Exception;

	PageResponse<WishlistDTO> getMyWishlist(int page, int size) throws Exception;

}
