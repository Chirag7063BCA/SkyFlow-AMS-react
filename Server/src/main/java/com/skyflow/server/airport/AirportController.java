package com.skyflow.server.airport;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/airports")
public class AirportController {

    private final AirportCatalogService airportCatalogService;

    public AirportController(AirportCatalogService airportCatalogService) {
        this.airportCatalogService = airportCatalogService;
    }

    @GetMapping
    public ResponseEntity<List<Airport>> getAirports(
            @RequestParam(required = false) String query) {
        return ResponseEntity.ok(airportCatalogService.searchAirports(query));
    }

    @GetMapping("/{iata}")
    public ResponseEntity<Airport> getAirportByIata(@PathVariable String iata) {
        return airportCatalogService.findByIata(iata)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
