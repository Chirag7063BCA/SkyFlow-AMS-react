package com.skyflow.server.admin;

import com.skyflow.server.admin.dto.FlightStatusRequest;
import com.skyflow.server.booking.BookingService;
import com.skyflow.server.booking.dto.BookingDto;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/bookings")
public class AdminBookingController {

    private final BookingService bookingService;

    public AdminBookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping
    public ResponseEntity<List<BookingDto>> getAllBookings(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String bucket) {
        return ResponseEntity.ok(bookingService.getAllBookings(email, query, bucket));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<BookingDto> updateBookingStatus(
            @PathVariable Long id,
            @RequestBody(required = false) FlightStatusRequest req) {
        return bookingService.updateStatus(id, req != null ? req.status() : null)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBooking(@PathVariable Long id) {
        return bookingService.deleteBooking(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
