package com.skyflow.server.flight;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Shared in-memory cached flight catalog read by Client and invalidated by Admin mutations.
 */
@Service
public class FlightCatalogService {

    private final FlightRepository flightRepository;
    private volatile List<Flight> cachedFlights;

    public FlightCatalogService(FlightRepository flightRepository) {
        this.flightRepository = flightRepository;
    }

    public List<Flight> getAllFlights() {
        List<Flight> current = cachedFlights;
        if (current == null) {
            synchronized (this) {
                current = cachedFlights;
                if (current == null) {
                    current = List.copyOf(flightRepository.findAllByOrderByIdDesc());
                    cachedFlights = current;
                }
            }
        }
        return current;
    }

    public void invalidateCache() {
        cachedFlights = null;
    }

    public List<Flight> filterFlights(
            String from,
            String to,
            String airline,
            String status,
            String tripType,
            String departureDate,
            String query,
            String bucket) {

        String f = normalize(from);
        String t = normalize(to);
        String a = normalize(airline);
        String s = normalize(status);
        String tt = normalize(tripType);
        String dd = normalize(departureDate);
        String q = normalize(query);
        String b = normalize(bucket);

        List<Flight> all = getAllFlights();
        if (f == null && t == null && a == null && s == null
                && tt == null && dd == null && q == null && b == null) {
            return all;
        }

        String aLower = a != null ? a.toLowerCase(Locale.ROOT) : null;
        String qLower = q != null ? q.toLowerCase(Locale.ROOT) : null;

        return all.stream()
                .filter(fl -> matchesBucket(fl.getStatus(), fl.getDepartureDate(), b))
                .filter(fl -> f == null || equalsIgnoreCase(fl.getFromAirportCode(), f))
                .filter(fl -> t == null || equalsIgnoreCase(fl.getToAirportCode(), t))
                .filter(fl -> aLower == null || containsIgnoreCase(fl.getAirline(), aLower))
                .filter(fl -> s == null || equalsIgnoreCase(fl.getStatus(), s))
                .filter(fl -> tt == null || equalsIgnoreCase(fl.getTripType(), tt))
                .filter(fl -> dd == null || dd.equals(fl.getDepartureDate()))
                .filter(fl -> qLower == null
                        || containsIgnoreCase(fl.getFlightNumber(), qLower)
                        || containsIgnoreCase(fl.getAirline(), qLower)
                        || containsIgnoreCase(fl.getOriginCity(), qLower)
                        || containsIgnoreCase(fl.getDestinationCity(), qLower)
                        || containsIgnoreCase(fl.getFromAirportCode(), qLower)
                        || containsIgnoreCase(fl.getToAirportCode(), qLower))
                .toList();
    }

    private boolean matchesBucket(String flightStatus, String departureDate, String bucket) {
        if (bucket == null) return true;
        boolean ended = isFlightEnded(flightStatus, departureDate);
        if ("history".equalsIgnoreCase(bucket)) return ended;
        if ("active".equalsIgnoreCase(bucket)) return !ended;
        return true;
    }

    public boolean isFlightEnded(String flightStatus, String departureDate) {
        if (equalsIgnoreCase(flightStatus, "Completed")
                || equalsIgnoreCase(flightStatus, "Landed")
                || equalsIgnoreCase(flightStatus, "Ended")
                || equalsIgnoreCase(flightStatus, "Arrived")
                || equalsIgnoreCase(flightStatus, "Cancelled")) {
            return true;
        }
        String dep = normalize(departureDate);
        if (dep == null) return false;
        try {
            return LocalDate.parse(dep).isBefore(LocalDate.now());
        } catch (DateTimeParseException ex) {
            return false;
        }
    }

    public Optional<Flight> findByFlightNumber(String flightNumber) {
        String target = normalize(flightNumber);
        if (target == null) {
            return Optional.empty();
        }
        return getAllFlights().stream()
                .filter(fl -> fl.getFlightNumber() != null
                        && fl.getFlightNumber().equalsIgnoreCase(target))
                .findFirst();
    }

    public Optional<Flight> findById(Long id) {
        if (id == null) return Optional.empty();
        return getAllFlights().stream()
                .filter(fl -> id.equals(fl.getId()))
                .findFirst();
    }

    private String normalize(String value) {
        return (value != null && !value.isBlank()) ? value.trim() : null;
    }

    private boolean equalsIgnoreCase(String a, String b) {
        return a != null && a.equalsIgnoreCase(b);
    }

    private boolean containsIgnoreCase(String value, String needleLower) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needleLower);
    }
}
