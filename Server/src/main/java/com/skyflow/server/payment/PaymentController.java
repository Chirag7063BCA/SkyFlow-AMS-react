package com.skyflow.server.payment;

import com.skyflow.server.booking.dto.BookingDto;
import com.skyflow.server.booking.dto.BookingRequest;
import com.skyflow.server.payment.dto.CheckoutSessionRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    public record ConfirmSessionRequest(String sessionId, BookingRequest booking) {}

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getPaymentConfig() {
        return ResponseEntity.ok(Map.of(
                "enabled", paymentService.isConfigured(),
                "provider", "stripe",
                "mode", paymentService.getMode()));
    }

    @PostMapping("/create-checkout-session")
    public ResponseEntity<Map<String, Object>> createCheckoutSession(
            @RequestBody(required = false) CheckoutSessionRequest req) {
        if (req == null || req.booking() == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", "Booking details are required."));
        }
        try {
            return ResponseEntity.ok(paymentService.createCheckoutSession(req.booking(), req.origin()));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }

    @PostMapping("/confirm-session")
    public ResponseEntity<Map<String, Object>> confirmSession(
            @RequestBody(required = false) ConfirmSessionRequest req) {
        String sessionId = req != null ? req.sessionId() : "";
        BookingRequest fallback = req != null ? req.booking() : null;
        try {
            BookingDto dto = paymentService.confirmSessionAndCreateBooking(sessionId, fallback);
            return ResponseEntity.ok(Map.of("success", true, "booking", dto));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", ex.getMessage()));
        }
    }
}
