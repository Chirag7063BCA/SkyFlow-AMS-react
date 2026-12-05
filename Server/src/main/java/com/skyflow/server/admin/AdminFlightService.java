package com.skyflow.server.admin;

import com.skyflow.server.admin.dto.FlightRequest;
import com.skyflow.server.admin.dto.FlightResponse;
import com.skyflow.server.booking.BookingService;
import com.skyflow.server.flight.Flight;
import com.skyflow.server.flight.FlightCatalogService;
import com.skyflow.server.flight.FlightRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Admin flight CMS service handling validation, persistence, and catalog cache invalidation.
 */
@Service
public class AdminFlightService {

    private final FlightRepository flightRepository;
    private final FlightCatalogService flightCatalogService;
    private final BookingService bookingService;

    public AdminFlightService(
            FlightRepository flightRepository,
            FlightCatalogService flightCatalogService,
            BookingService bookingService) {
        this.flightRepository = flightRepository;
        this.flightCatalogService = flightCatalogService;
        this.bookingService = bookingService;
    }

    public ResponseEntity<FlightResponse> createFlight(FlightRequest req) {
        String validationError = validateFlightRequest(req);
        if (validationError != null) {
            return ResponseEntity.badRequest()
                    .body(new FlightResponse(false, validationError, null));
        }

        String flightNum = req.flightNumber().trim().toUpperCase();
        String depDate = normalize(req.departureDate());

        boolean duplicate = depDate != null
                ? flightRepository
                        .findByFlightNumberIgnoreCaseAndDepartureDate(flightNum, depDate)
                        .isPresent()
                : flightRepository
                        .findByFlightNumberIgnoreCase(flightNum)
                        .isPresent();

        if (duplicate) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new FlightResponse(
                            false,
                            "Flight " + flightNum + " already exists for this schedule.",
                            null));
        }

        Flight flight = new Flight();
        String applyError = applyFlightRequest(flight, req);
        if (applyError != null) {
            return ResponseEntity.badRequest()
                    .body(new FlightResponse(false, applyError, null));
        }

        Flight saved = flightRepository.save(flight);
        flightCatalogService.invalidateCache();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new FlightResponse(
                        true,
                        "Flight " + saved.getFlightNumber() + " released successfully!",
                        saved));
    }

    public ResponseEntity<FlightResponse> updateFlight(Long id, FlightRequest req) {
        Optional<Flight> existingOpt = flightRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FlightResponse(false, "Flight not found.", null));
        }

        String validationError = validateFlightRequest(req);
        if (validationError != null) {
            return ResponseEntity.badRequest()
                    .body(new FlightResponse(false, validationError, null));
        }

        Flight flight = existingOpt.get();
        String applyError = applyFlightRequest(flight, req);
        if (applyError != null) {
            return ResponseEntity.badRequest()
                    .body(new FlightResponse(false, applyError, null));
        }

        Flight saved = flightRepository.save(flight);
        flightCatalogService.invalidateCache();
        bookingService.invalidateCache();
        return ResponseEntity.ok(new FlightResponse(
                true,
                "Flight " + saved.getFlightNumber() + " updated successfully!",
                saved));
    }

    public ResponseEntity<FlightResponse> updateFlightStatus(Long id, String status) {
        String nextStatus = normalize(status);
        if (nextStatus == null) {
            return ResponseEntity.badRequest()
                    .body(new FlightResponse(false, "Flight status is required.", null));
        }

        Optional<Flight> existingOpt = flightRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FlightResponse(false, "Flight not found.", null));
        }

        Flight flight = existingOpt.get();
        flight.setStatus(nextStatus);
        Flight saved = flightRepository.save(flight);
        flightCatalogService.invalidateCache();
        bookingService.invalidateCache();
        return ResponseEntity.ok(new FlightResponse(
                true,
                "Flight status updated to " + saved.getStatus() + ".",
                saved));
    }

    public ResponseEntity<FlightResponse> deleteFlight(Long id) {
        Optional<Flight> existingOpt = flightRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new FlightResponse(false, "Flight not found.", null));
        }

        flightRepository.delete(existingOpt.get());
        flightCatalogService.invalidateCache();
        bookingService.invalidateCache();
        return ResponseEntity.ok(new FlightResponse(
                true,
                "Flight deleted successfully.",
                null));
    }

    private String validateFlightRequest(FlightRequest req) {
        if (req == null
                || normalize(req.flightNumber()) == null
                || normalize(req.airline()) == null
                || normalize(req.originCity()) == null
                || normalize(req.destinationCity()) == null
                || normalize(req.fromAirportCode()) == null
                || normalize(req.toAirportCode()) == null
                || normalize(req.departureTime()) == null
                || normalize(req.arrivalTime()) == null) {
            return "Please fill all required flight route, airline, and schedule fields.";
        }
        if (req.fromAirportCode().trim().equalsIgnoreCase(req.toAirportCode().trim())) {
            return "Origin and destination airports cannot be the same.";
        }
        return null;
    }

    private String applyFlightRequest(Flight flight, FlightRequest req) {
        int ecoSeats = safeNonNegative(req.economySeats());
        int premSeats = safeNonNegative(req.premiumEconomySeats());
        int busSeats = safeNonNegative(req.businessSeats());
        int firstSeats = safeNonNegative(req.firstClassSeats());
        int cabinSum = ecoSeats + premSeats + busSeats + firstSeats;

        int totalSeats = req.totalSeats() != null
                ? Math.max(0, req.totalSeats())
                : cabinSum;

        if (totalSeats <= 0) {
            return "Total seats must be greater than 0.";
        }
        if (cabinSum > 0 && cabinSum > totalSeats) {
            return "Cabin seat allocation (" + cabinSum + ") exceeds total seats (" + totalSeats + ").";
        }
        if (cabinSum == 0) {
            ecoSeats = totalSeats;
        }

        int stops = req.stops() != null
                ? Math.max(0, req.stops())
                : (Boolean.FALSE.equals(req.nonStop()) ? 1 : 0);

        Integer economyFare = req.economyFare() != null
                ? Math.max(0, req.economyFare())
                : parseFareInt(req.fare());
        if (economyFare == null || economyFare <= 0) {
            return "Economy base fare must be greater than 0.";
        }

        Integer premiumFare = req.premiumEconomyFare() != null
                ? Math.max(0, req.premiumEconomyFare())
                : Math.round(economyFare * 1.45f);
        Integer businessFare = req.businessFare() != null
                ? Math.max(0, req.businessFare())
                : Math.round(economyFare * 2.4f);
        Integer firstFare = req.firstClassFare() != null
                ? Math.max(0, req.firstClassFare())
                : Math.round(economyFare * 3.8f);

        String currency = normalize(req.currency()) != null
                ? req.currency().trim().toUpperCase()
                : "INR";
        String currencySymbol = "USD".equals(currency) ? "$" : "₹";

        flight.setFlightNumber(req.flightNumber().trim().toUpperCase());
        flight.setAirline(req.airline().trim());
        flight.setOriginCity(req.originCity().trim());
        flight.setDestinationCity(req.destinationCity().trim());
        flight.setFromAirportCode(req.fromAirportCode().trim().toUpperCase());
        flight.setToAirportCode(req.toAirportCode().trim().toUpperCase());
        flight.setTripType("One Way");
        flight.setDepartureDate(normalize(req.departureDate()));
        flight.setReturnDate(null);
        flight.setReturnDepartureTime(null);
        flight.setReturnArrivalTime(null);
        flight.setReturnDuration(null);
        flight.setDepartureTime(req.departureTime().trim());
        flight.setArrivalTime(req.arrivalTime().trim());
        flight.setDuration(normalize(req.duration()) != null ? req.duration().trim() : "2h 15m");
        flight.setStops(stops);
        flight.setNonStop(stops == 0);
        flight.setStopDetails(stops > 0 ? normalize(req.stopDetails()) : null);
        flight.setAircraft(normalize(req.aircraft()) != null ? req.aircraft().trim() : "Airbus A320neo");
        flight.setStatus(normalize(req.status()) != null ? req.status().trim() : "Scheduled");

        flight.setTotalSeats(totalSeats);
        flight.setEconomySeats(ecoSeats);
        flight.setPremiumEconomySeats(premSeats);
        flight.setBusinessSeats(busSeats);
        flight.setFirstClassSeats(firstSeats);

        flight.setCurrency(currency);
        flight.setEconomyFare(economyFare);
        flight.setPremiumEconomyFare(premiumFare);
        flight.setBusinessFare(businessFare);
        flight.setFirstClassFare(firstFare);
        flight.setFare(currencySymbol + economyFare);

        return null;
    }

    private int safeNonNegative(Integer value) {
        return value != null ? Math.max(0, value) : 0;
    }

    private Integer parseFareInt(String fare) {
        if (fare == null || fare.isBlank()) return null;
        String digits = fare.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) return null;
        return Integer.parseInt(digits);
    }

    private String normalize(String value) {
        return (value != null && !value.isBlank()) ? value.trim() : null;
    }
}
