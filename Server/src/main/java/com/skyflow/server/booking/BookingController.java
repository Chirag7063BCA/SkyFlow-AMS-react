package com.skyflow.server.booking;

import com.skyflow.server.booking.dto.BookingDto;
import com.skyflow.server.booking.dto.BookingRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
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
    public ResponseEntity<BookingDto> createBooking(@RequestBody BookingRequest req) {
        if (req == null || req.userEmail() == null || req.userEmail().isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.createBooking(req));
    }
}
