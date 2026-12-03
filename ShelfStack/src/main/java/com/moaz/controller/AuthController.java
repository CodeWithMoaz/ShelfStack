package com.moaz.controller;

import com.moaz.exception.UserException;
import com.moaz.payload.dto.UserDTO;
import com.moaz.payload.request.ForgotPasswordRequest;
import com.moaz.payload.request.LoginRequest;
import com.moaz.payload.request.ResetPasswordRequest;
import com.moaz.payload.response.ApiResponse;
import com.moaz.payload.response.AuthResponse;
import com.moaz.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

	private final AuthService authService;

	@PostMapping("/signup")
	public ResponseEntity<AuthResponse> signupHandler(
					@RequestBody UserDTO req
					) throws UserException {

		AuthResponse res = authService.signup(req);

		return ResponseEntity.ok(res);
	}

	@PostMapping("/login")
	public ResponseEntity<AuthResponse> loginHandler(
					@Valid  @RequestBody LoginRequest req
					) throws UserException {

		//AuthResponse res = authService.login(req.getUsername(), req.getPassword
		// ());
		AuthResponse res = authService.login(req.getEmail(), req.getPassword());

		return ResponseEntity.ok(res);
	}

	@PostMapping("/forgot-password")
	public ResponseEntity<ApiResponse> forgotPassword(
					@RequestBody ForgotPasswordRequest request
	) throws UserException {

		authService.createPasswordResetToken(request.getEmail());

		ApiResponse res = new ApiResponse(
						"A reset link was sent to your email.", true);

		return ResponseEntity.ok(res);
	}

	@PostMapping("/reset-password")
	public ResponseEntity<ApiResponse> resetPassword(
					@RequestBody ResetPasswordRequest request
	) throws Exception {

		authService.resetPassword(request.getToken(), request.getPassword());

		ApiResponse res = new ApiResponse(
						"Password reset successfully!.", true);

		return ResponseEntity.ok(res);
	}

}
