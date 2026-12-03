package com.moaz.service;

import com.moaz.exception.UserException;
import com.moaz.model.User;
import com.moaz.payload.request.ProfileUpdateRequest;
import com.moaz.payload.dto.UserDTO;
import com.moaz.payload.response.UserDeletionResponse;

import java.util.List;

public interface UserService {

	public User getCurrentUser() throws Exception;

	UserDTO updateCurrentUser(ProfileUpdateRequest request) throws Exception, UserException;

	public List<UserDTO> getAllUsers();

	UserDeletionResponse deleteUser(Long userId) throws Exception;

	UserDTO setUserBlocked(Long userId, boolean blocked) throws Exception;

	User findById(Long id) throws Exception;
}
