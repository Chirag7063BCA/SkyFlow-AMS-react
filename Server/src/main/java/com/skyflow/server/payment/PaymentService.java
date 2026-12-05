package com.skyflow.server.payment;

import com.skyflow.server.booking.BookingService;
import com.skyflow.server.booking.dto.BookingDto;
import com.skyflow.server.booking.dto.BookingRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PaymentService {

    private final BookingService bookingService;
    private final RestClient stripeClient;
    private final String configuredSecretKey;
    private final Map<String, BookingRequest> pendingBookings = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Object> sessionLocks = new ConcurrentHashMap<>();

    public PaymentService(
            BookingService bookingService,
            @Value("${stripe.secret.key:}") String configuredSecretKey) {
        this.bookingService = bookingService;
        this.configuredSecretKey = configuredSecretKey != null ? configuredSecretKey.trim() : "";
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.stripeClient = RestClient.builder()
                .baseUrl("https://api.stripe.com")
                .requestFactory(new JdkClientHttpRequestFactory(httpClient))
                .build();
    }

    public boolean isConfigured() {
        return !resolveSecretKey().isBlank();
    }

    public String getMode() {
        String key = resolveSecretKey();
        if (key.startsWith("sk_live_") || key.startsWith("rk_live_"))
            return "live";
        if (key.startsWith("sk_test_") || key.startsWith("rk_test_"))
            return "test";
        return "unconfigured";
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> createCheckoutSession(BookingRequest req, String rawOrigin) {
        String secretKey = resolveSecretKey();
        if (secretKey.isBlank()) {
            throw new IllegalStateException(
                    "Stripe is not configured yet. Add STRIPE_SECRET_KEY (sk_test_...) in Server/.env or application.properties.");
        }
        if (req == null || req.userEmail() == null || req.userEmail().isBlank()) {
            throw new IllegalArgumentException("Account email is required to start payment.");
        }

        BookingRequest verifiedReq = bookingService.verifyAndNormalizeRequest(req);
        int seatsNeeded = verifiedReq.seatCount() != null && verifiedReq.seatCount() > 0 ? verifiedReq.seatCount() : 1;
        String travelClass = safe(verifiedReq.travelClass(), "Economy");

        String checkoutRef = UUID.randomUUID().toString();
        pendingBookings.put(checkoutRef, verifiedReq);

        String origin = sanitizeOrigin(rawOrigin);
        String currency = safe(verifiedReq.currency(), "INR").toLowerCase(Locale.ROOT);
        boolean zeroDecimal = "jpy".equals(currency);
        long unitAmount = zeroDecimal
                ? Math.max(50L, Math.round(verifiedReq.totalAmount()))
                : Math.max(100L, Math.round(verifiedReq.totalAmount() * 100.0));
        String flightTitle = (verifiedReq.flightNumber() != null ? verifiedReq.flightNumber() : "SkyFlow Flight")
                + " (" + safe(verifiedReq.originCode(), "DEL") + " to " + safe(verifiedReq.destinationCode(), "BOM") + ")";

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("mode", "payment");
        form.add("customer_email", verifiedReq.userEmail().trim().toLowerCase(Locale.ROOT));
        form.add("client_reference_id", checkoutRef);
        form.add("success_url", origin + "/bookings?stripe_session_id={CHECKOUT_SESSION_ID}");
        form.add("cancel_url", origin + "/flights?payment=cancelled");
        form.add("line_items[0][quantity]", "1");
        form.add("line_items[0][price_data][currency]", currency);
        form.add("line_items[0][price_data][unit_amount]", String.valueOf(unitAmount));
        form.add("line_items[0][price_data][product_data][name]", "SkyFlow Flight Ticket · " + flightTitle);
        form.add("line_items[0][price_data][product_data][description]",
                travelClass + " · " + seatsNeeded + " passenger(s) · " + safe(verifiedReq.date(), "Upcoming"));

        try {
            Map<String, Object> session = stripeClient.post()
                    .uri("/v1/checkout/sessions")
                    .header("Authorization", "Bearer " + secretKey)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(Map.class);

            if (session == null || session.get("url") == null) {
                pendingBookings.remove(checkoutRef);
                throw new IllegalStateException("Stripe did not return a checkout URL.");
            }
            return Map.of(
                    "success", true,
                    "sessionId", String.valueOf(session.get("id")),
                    "url", String.valueOf(session.get("url")));
        } catch (RestClientResponseException ex) {
            pendingBookings.remove(checkoutRef);
            throw new IllegalStateException(
                    "Stripe error (" + ex.getStatusCode().value() + "): check your Stripe secret key.");
        }
    }

    @SuppressWarnings("unchecked")
    public BookingDto confirmSessionAndCreateBooking(String sessionId, BookingRequest fallbackBooking) {
        if (sessionId == null || sessionId.isBlank()) {
            throw new IllegalArgumentException("Stripe session ID is required.");
        }
        String cleanSessionId = sessionId.trim();
        Object lock = sessionLocks.computeIfAbsent(cleanSessionId, k -> new Object());

        synchronized (lock) {
            try {
                Optional<BookingDto> existing = bookingService.findByPaymentRef(cleanSessionId);
                if (existing.isPresent()) {
                    return existing.get();
                }

                String secretKey = resolveSecretKey();
                if (secretKey.isBlank()) {
                    throw new IllegalStateException("Stripe secret key is missing on the server.");
                }

                Map<String, Object> session;
                try {
                    session = stripeClient.get()
                            .uri("/v1/checkout/sessions/{id}", cleanSessionId)
                            .header("Authorization", "Bearer " + secretKey)
                            .retrieve()
                            .body(Map.class);
                } catch (RestClientResponseException ex) {
                    throw new IllegalStateException(
                            "Unable to verify Stripe payment session (" + ex.getStatusCode().value() + ").");
                }

                if (session == null || !"paid".equalsIgnoreCase(String.valueOf(session.get("payment_status")))) {
                    throw new IllegalStateException("Payment has not been completed on Stripe yet.");
                }

                Object refObj = session.get("client_reference_id");
                String clientRef = refObj != null ? String.valueOf(refObj) : "";
                BookingRequest bookingReq = !clientRef.isBlank() ? pendingBookings.remove(clientRef) : null;
                if (bookingReq == null) {
                    if (fallbackBooking == null) {
                        throw new IllegalStateException(
                                "Booking details expired before confirmation. Please retry from Flights.");
                    }
                    bookingReq = bookingService.verifyAndNormalizeRequest(fallbackBooking);
                }

                return bookingService.createBooking(bookingReq, cleanSessionId);
            } finally {
                sessionLocks.remove(cleanSessionId, lock);
            }
        }
    }

    private String resolveSecretKey() {
        if (!configuredSecretKey.isBlank())
            return configuredSecretKey;
        String envVal = System.getenv("STRIPE_SECRET_KEY");
        if (envVal != null && !envVal.isBlank())
            return envVal.trim();

        for (Path path : List.of(Path.of(".env"), Path.of("Server/.env"), Path.of("../Server/.env"))) {
            String fromFile = readEnvKey(path, "STRIPE_SECRET_KEY");
            if (!fromFile.isBlank())
                return fromFile;
        }
        return "";
    }

    private String readEnvKey(Path filePath, String key) {
        try {
            if (!Files.isRegularFile(filePath))
                return "";
            for (String line : Files.readAllLines(filePath)) {
                String trimmed = line.trim();
                if (trimmed.isEmpty() || trimmed.startsWith("#"))
                    continue;
                int eq = trimmed.indexOf('=');
                if (eq > 0 && trimmed.substring(0, eq).trim().equals(key)) {
                    String val = trimmed.substring(eq + 1).trim();
                    if ((val.startsWith("\"") && val.endsWith("\""))
                            || (val.startsWith("'") && val.endsWith("'"))) {
                        val = val.substring(1, val.length() - 1).trim();
                    }
                    return (val.startsWith("sk_") || val.startsWith("rk_")) && !val.contains("your_stripe")
                            ? val
                            : "";
                }
            }
        } catch (Exception ignored) {
            // ignore unreadable optional .env
        }
        return "";
    }

    private String sanitizeOrigin(String origin) {
        if (origin != null && (origin.startsWith("http://") || origin.startsWith("https://"))) {
            return origin.replaceAll("/+$", "");
        }
        return "http://localhost:5173";
    }

    private String safe(String val, String fallback) {
        return (val != null && !val.isBlank()) ? val.trim() : fallback;
    }
}
