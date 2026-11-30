package com.skyflow.server.airport;

import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Shared in-memory cached catalog for deduplicated airports used by Client and Admin endpoints.
 */
@Service
public class AirportCatalogService {

    private final AirportRepository airportRepository;
    private volatile List<Airport> cachedAirports;

    public AirportCatalogService(AirportRepository airportRepository) {
        this.airportRepository = airportRepository;
    }

    public List<Airport> getAllAirports() {
        List<Airport> current = cachedAirports;
        if (current == null) {
            synchronized (this) {
                current = cachedAirports;
                if (current == null) {
                    current = deduplicateAirports(airportRepository.findAll());
                    cachedAirports = current;
                }
            }
        }
        return current;
    }

    public List<Airport> searchAirports(String query) {
        List<Airport> all = getAllAirports();
        if (query == null || query.isBlank()) {
            return all;
        }

        String q = query.trim().toLowerCase(Locale.ROOT);
        return all.stream()
                .filter(a -> containsIgnoreCase(a.getCity(), q)
                        || containsIgnoreCase(a.getName(), q)
                        || containsIgnoreCase(a.getIata(), q))
                .toList();
    }

    public Optional<Airport> findByIata(String iata) {
        if (iata == null || iata.isBlank()) {
            return Optional.empty();
        }
        String target = iata.trim();
        return getAllAirports().stream()
                .filter(a -> a.getIata() != null && a.getIata().equalsIgnoreCase(target))
                .findFirst();
    }

    private List<Airport> deduplicateAirports(List<Airport> airports) {
        Map<String, Airport> uniqueByIata = new LinkedHashMap<>();
        Set<String> seenNameCity = new HashSet<>();

        for (Airport airport : airports) {
            String iata = airport.getIata() == null
                    ? ""
                    : airport.getIata().trim().toUpperCase(Locale.ROOT);
            String city = airport.getCity() == null
                    ? ""
                    : airport.getCity().trim().toLowerCase(Locale.ROOT);
            String name = airport.getName() == null
                    ? ""
                    : airport.getName().trim().toLowerCase(Locale.ROOT);
            String nameCityKey = city + "|" + name;

            String primaryKey = !iata.isEmpty() ? iata : nameCityKey;
            if (uniqueByIata.containsKey(primaryKey) || seenNameCity.contains(nameCityKey)) {
                continue;
            }
            uniqueByIata.put(primaryKey, airport);
            seenNameCity.add(nameCityKey);
        }

        return List.copyOf(uniqueByIata.values());
    }

    private boolean containsIgnoreCase(String value, String needleLower) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needleLower);
    }
}
