package com.skyflow.server;

import com.skyflow.server.admin.AdminAuthController;
import com.skyflow.server.airport.AirportCatalogService;
import com.skyflow.server.booking.BookingService;
import com.skyflow.server.flight.FlightCatalogService;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

import java.util.concurrent.CompletableFuture;

@SpringBootApplication
public class ServerApplication {

	private final AirportCatalogService airportCatalogService;
	private final FlightCatalogService flightCatalogService;
	private final BookingService bookingService;
	private final AdminAuthController adminAuthController;

	public ServerApplication(
			AirportCatalogService airportCatalogService,
			FlightCatalogService flightCatalogService,
			BookingService bookingService,
			AdminAuthController adminAuthController) {
		this.airportCatalogService = airportCatalogService;
		this.flightCatalogService = flightCatalogService;
		this.bookingService = bookingService;
		this.adminAuthController = adminAuthController;
	}

	public static void main(String[] args) {
		SpringApplication.run(ServerApplication.class, args);
	}

	@EventListener(ApplicationReadyEvent.class)
	public void warmUpCachesAsync() {
		CompletableFuture.runAsync(() -> {
			try {
				airportCatalogService.getAllAirports();
				flightCatalogService.getAllFlights();
				bookingService.getCachedBookings();
				adminAuthController.ensureDefaultAdmin();
			} catch (Exception ignored) {
				// Lazy fallback handles requests if warmup runs before DB readiness
			}
		});
	}
}
