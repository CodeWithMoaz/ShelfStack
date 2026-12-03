package com.moaz.payload.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProfileUpdateRequest {

	@NotBlank(message = "Full name is required.")
	@Size(max = 255, message = "Full name must be 255 characters or fewer.")
	private String fullName;

	@Size(max = 50, message = "Phone number must be 50 characters or fewer.")
	private String phone;

	@Size(max = 2_800_000, message = "Profile image must be 2 MB or smaller.")
	private String profileImage;
}
