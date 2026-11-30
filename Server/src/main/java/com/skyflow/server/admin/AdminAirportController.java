package com.skyflow.server.admin;

import com.skyflow.server.airport.Airport;
import com.skyflow.server.airport.AirportCatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/airports")
public class AdminAirportController {

    private final AirportCatalogService airportCatalogService;

    public AdminAirportController(AirportCatalogService airportCatalogService) {
        this.airportCatalogService = airportCatalogService;
    }

    @GetMapping
    public ResponseEntity<List<Airport>> getAdminAirports(
            @RequestParam(required = false) String query) {
        return ResponseEntity.ok(airportCatalogService.searchAirports(query));
    }
}
