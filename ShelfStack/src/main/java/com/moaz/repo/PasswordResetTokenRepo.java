package com.moaz.repo;

import com.moaz.model.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PasswordResetTokenRepo extends JpaRepository<PasswordResetToken, Long> {

	long deleteByUser_Id(Long userId);

	Optional<PasswordResetToken> findByToken(String token);


}
