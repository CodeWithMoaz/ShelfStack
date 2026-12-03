package com.moaz.model;

import com.moaz.domain.ReservationStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

import static com.moaz.domain.ReservationStatus.PENDING;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Reservation {

	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	private Long id;

	@ManyToOne
	private User user;

	@ManyToOne
	private Book book;

	@Column(nullable = false, columnDefinition = "integer default 1")
	@Builder.Default
	private Integer quantity = 1;

	@Enumerated(EnumType.STRING)
	@Builder.Default
	private ReservationStatus status = PENDING;

	private LocalDateTime reservedAt;
	private LocalDateTime availableAt;
	private LocalDateTime availableUntil;

	@Column(name = "fulfilled_at")
	private LocalDateTime fulfilledAt;

	@Column(name = "cancelled_at")
	private LocalDateTime cancelledAt;

	@Column(name = "queue_position")
	private Integer queuePosition;

	@Column(name = "notofocation_sent", nullable = false)
	@Builder.Default
	private Boolean notificationSent = false;

	@Column(columnDefinition = "TEXT")
	private String notes;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false,  updatable = false)
	private LocalDateTime createdAt;

	@UpdateTimestamp
	private LocalDateTime updatedAt;

	public boolean canBeCancelled() {

		return status == PENDING || status == ReservationStatus.AVAILABLE;
	}

	public boolean hasExpired() {
		return status == ReservationStatus.EXPIRED
						|| (status == ReservationStatus.AVAILABLE
										&& availableUntil != null
										&& !LocalDateTime.now().isBefore(availableUntil));
	}
}
