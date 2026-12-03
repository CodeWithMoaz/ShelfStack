package com.moaz.repo;

import com.moaz.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepo extends JpaRepository<User, Long> {

	User findByEmail(String email);

}
