package com.skyflow.server.flight;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FlightRepository extends JpaRepository<Flight, Long> {

    List<Flight> findAllByOrderByIdDesc();

    Optional<Flight> findByFlightNumberIgnoreCase(String flightNumber);

    Optional<Flight> findByFlightNumberIgnoreCaseAndDepartureDate(
            String flightNumber, String departureDate);
}
