package com.skyflow.server.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByUserEmailIgnoreCaseOrderByIdDesc(String userEmail);

    List<Booking> findAllByOrderByIdDesc();

    Optional<Booking> findByPnrIgnoreCase(String pnr);

    Optional<Booking> findByPaymentRef(String paymentRef);

    List<Booking> findByFlightNumberIgnoreCaseAndTravelDate(String flightNumber, String travelDate);
}
