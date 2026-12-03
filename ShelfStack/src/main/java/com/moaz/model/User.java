package com.moaz.model;

import com.moaz.domain.AuthProvider;
import com.moaz.domain.UserRole;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	private Long id;

	private String email;

	private String fullName;

	private UserRole role;

	private String Phone;

	private AuthProvider authProvider = AuthProvider.LOCAL;

	private String googleId;

	@Lob
	@Column(columnDefinition = "LONGTEXT")
	private String profileImage;

	private String password;

	@Builder.Default
	@Column(nullable = false)
	private boolean blocked = false;

	private LocalDateTime lastLogin;

	@CreationTimestamp
	private LocalDateTime createdAt;

	@UpdateTimestamp
	private LocalDateTime updatedAt;


}
