package com.moaz.mapper;

import com.moaz.model.Wishlist;
import com.moaz.payload.dto.WishlistDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class WishlistMapper {

	private final BookMapper bookMapper;

	public WishlistDTO toDTO(Wishlist wishlist) {

		if(wishlist == null) {
			return null;
		}

		WishlistDTO dto = new WishlistDTO();
		dto.setId(wishlist.getId());

		if (wishlist.getUser() != null) {
			dto.setUserId(wishlist.getUser().getId());
			dto.setUserFullName(wishlist.getUser().getFullName());
		}

		if (wishlist.getBook() != null) {
			dto.setBook(bookMapper.toDTO(wishlist.getBook()));
		}

		dto.setAddedAt(wishlist.getAddedAt());
		dto.setNotes(wishlist.getNotes());

		return dto;
	}


}
