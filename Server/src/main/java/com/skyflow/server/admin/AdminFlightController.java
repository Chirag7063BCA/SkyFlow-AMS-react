package com.skyflow.server.admin;

import com.skyflow.server.admin.dto.FlightRequest;
import com.skyflow.server.admin.dto.FlightResponse;
import com.skyflow.server.admin.dto.FlightStatusRequest;
import com.skyflow.server.flight.Flight;
import com.skyflow.server.flight.FlightCatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/flights")
public class AdminFlightController {

    private final FlightCatalogService flightCatalogService;
    private final AdminFlightService adminFlightService;

    public AdminFlightController(
            FlightCatalogService flightCatalogService,
            AdminFlightService adminFlightService) {
        this.flightCatalogService = flightCatalogService;
        this.adminFlightService = adminFlightService;
    }

    @GetMapping
    public ResponseEntity<List<Flight>> getAdminFlights(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String airline,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String bucket) {
        return ResponseEntity.ok(
                flightCatalogService.filterFlights(
                        null, null, airline, status, null, null, query, bucket));
    }

    @PostMapping
    public ResponseEntity<FlightResponse> createFlight(@RequestBody FlightRequest req) {
        return adminFlightService.createFlight(req);
    }

    @PutMapping("/{id}")
    public ResponseEntity<FlightResponse> updateFlight(
            @PathVariable Long id,
            @RequestBody FlightRequest req) {
        return adminFlightService.updateFlight(id, req);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<FlightResponse> updateFlightStatus(
            @PathVariable Long id,
            @RequestBody(required = false) FlightStatusRequest req) {
        return adminFlightService.updateFlightStatus(id, req != null ? req.status() : null);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<FlightResponse> deleteFlight(@PathVariable Long id) {
        return adminFlightService.deleteFlight(id);
    }
}
