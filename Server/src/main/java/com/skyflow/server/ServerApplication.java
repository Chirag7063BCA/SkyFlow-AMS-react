package com.skyflow.server;

import com.skyflow.server.admin.AdminAuthController;
import com.skyflow.server.airport.AirportCatalogService;
import com.skyflow.server.auth.AuthService;
import com.skyflow.server.booking.BookingService;
import com.skyflow.server.flight.FlightCatalogService;
import com.skyflow.server.support.SupportTicketService;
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
	private final AuthService authService;
	private final SupportTicketService supportTicketService;

	public ServerApplication(
			AirportCatalogService airportCatalogService,
			FlightCatalogService flightCatalogService,
			BookingService bookingService,
			AdminAuthController adminAuthController,
			AuthService authService,
			SupportTicketService supportTicketService) {
		this.airportCatalogService = airportCatalogService;
		this.flightCatalogService = flightCatalogService;
		this.bookingService = bookingService;
		this.adminAuthController = adminAuthController;
		this.authService = authService;
		this.supportTicketService = supportTicketService;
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
				authService.getAllUsersSummary();
				supportTicketService.getAllTicketsSummary();
			} catch (Exception ignored) {
				// Lazy fallback handles requests if warmup runs before DB readiness
			}
		});
	}
}
