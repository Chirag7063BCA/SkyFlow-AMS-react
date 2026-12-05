package com.skyflow.server.booking;

import com.skyflow.server.booking.dto.BookingDto;
import com.skyflow.server.booking.dto.BookingRequest;
import com.skyflow.server.payment.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final PaymentService paymentService;

    public BookingController(BookingService bookingService, PaymentService paymentService) {
        this.bookingService = bookingService;
        this.paymentService = paymentService;
    }

    @GetMapping
    public ResponseEntity<List<BookingDto>> getUserBookings(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String bucket) {
        return ResponseEntity.ok(bookingService.getBookingsByEmail(email, bucket));
    }

    @GetMapping("/pnr/{pnr}")
    public ResponseEntity<BookingDto> getBookingByPnr(@PathVariable String pnr) {
        return bookingService.findByPnr(pnr)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createBooking(@RequestBody BookingRequest req) {
        if (paymentService.isConfigured()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Direct booking is disabled while online payment is active."));
        }
        if (req == null || req.userEmail() == null || req.userEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Account email is required to book."));
        }
        try {
            BookingRequest verified = bookingService.verifyAndNormalizeRequest(req);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(bookingService.createBooking(verified));
        } catch (IllegalStateException | IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }
}
