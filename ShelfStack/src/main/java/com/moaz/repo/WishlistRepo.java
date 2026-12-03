package com.moaz.repo;

import com.moaz.model.Wishlist;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WishlistRepo extends JpaRepository<Wishlist, Long> {

	long deleteByUser_Id(Long userId);

	Page<Wishlist> findByUserId(Long userId, Pageable pageable);

	Wishlist findByUserIdAndBookId(Long userId, Long bookId);

	boolean existsByUserIdAndBookId(Long userId, Long bookId);
}
