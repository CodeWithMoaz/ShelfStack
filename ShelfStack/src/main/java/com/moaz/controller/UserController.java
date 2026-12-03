package com.moaz.controller;

import com.moaz.exception.UserException;
import com.moaz.mapper.UserMapper;
import com.moaz.payload.dto.UserDTO;
import com.moaz.payload.request.ProfileUpdateRequest;
import com.moaz.payload.response.UserDeletionResponse;
import com.moaz.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/users")
public class UserController {

	private final UserService userService;

	@GetMapping("/list")
	public ResponseEntity<List<UserDTO>> getAllUsers() throws Exception{
		return ResponseEntity.ok(
						userService.getAllUsers());
	}

	@DeleteMapping("/{userId}")
	public ResponseEntity<UserDeletionResponse> deleteUser(
					@PathVariable Long userId) throws Exception {
		return ResponseEntity.ok(userService.deleteUser(userId));
	}

	@PatchMapping("/{userId}/block")
	public ResponseEntity<UserDTO> setUserBlocked(
					@PathVariable Long userId,
					@RequestParam boolean blocked) throws Exception {
		return ResponseEntity.ok(userService.setUserBlocked(userId, blocked));
	}

	@GetMapping("/profile")
	public ResponseEntity<UserDTO> getUserProfile() throws Exception{
		return ResponseEntity.ok(
						UserMapper.toDTO(userService.getCurrentUser()));
	}

	@PutMapping("/profile")
	public ResponseEntity<UserDTO> updateUserProfile(
					@Valid @RequestBody ProfileUpdateRequest request
	) throws Exception, UserException {
		return ResponseEntity.ok(userService.updateCurrentUser(request));
	}

}
