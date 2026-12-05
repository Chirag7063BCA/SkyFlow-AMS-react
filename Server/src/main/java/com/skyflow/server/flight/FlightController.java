package com.skyflow.server.flight;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/flights")
public class FlightController {

    private final FlightCatalogService flightCatalogService;

    public FlightController(FlightCatalogService flightCatalogService) {
        this.flightCatalogService = flightCatalogService;
    }

    @GetMapping
    public ResponseEntity<List<Flight>> getFlights(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String airline,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String tripType,
            @RequestParam(required = false) String departureDate,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String bucket) {
        String effectiveBucket = (bucket == null || bucket.isBlank()) ? "active" : bucket;
        return ResponseEntity.ok(
                flightCatalogService.filterFlights(
                        from, to, airline, status, tripType, departureDate, query, effectiveBucket)
        );
    }

    @GetMapping("/{flightNumber}")
    public ResponseEntity<Flight> getFlightByNumber(
            @PathVariable String flightNumber) {
        return flightCatalogService.findByFlightNumber(flightNumber)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
