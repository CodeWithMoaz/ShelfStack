package com.moaz.service;

import com.moaz.payload.dto.ReservationDTO;
import com.moaz.payload.request.ReservationRequest;
import com.moaz.payload.request.ReservationSearchRequest;
import com.moaz.payload.response.PageResponse;

public interface ReservationService {

	ReservationDTO createReservation(ReservationRequest reservationRequest) throws Exception;

	ReservationDTO createReservationForUser(
					ReservationRequest reservationRequest, Long userId) throws Exception;

	ReservationDTO cancelReservation(Long reservationId) throws Exception;

	ReservationDTO fulfillReservation(Long reservationId) throws Exception;

	ReservationDTO pickupReservation(Long reservationId) throws Exception;

	PageResponse<ReservationDTO> getMyReservations(
					ReservationSearchRequest searchRequest) throws Exception;

	PageResponse<ReservationDTO> searchReservations(
					ReservationSearchRequest searchRequest);

}
