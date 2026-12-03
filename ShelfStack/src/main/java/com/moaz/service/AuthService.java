package com.moaz.service;

import com.moaz.exception.UserException;
import com.moaz.payload.dto.UserDTO;
import com.moaz.payload.response.AuthResponse;

public interface AuthService {

	AuthResponse login(String username, String password) throws UserException;
	AuthResponse signup(UserDTO req) throws UserException;

	void createPasswordResetToken(String email) throws UserException;
	void resetPassword(String token, String newPassword) throws Exception;

}
