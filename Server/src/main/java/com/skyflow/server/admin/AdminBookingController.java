package com.skyflow.server.admin;

import com.skyflow.server.admin.dto.FlightStatusRequest;
import com.skyflow.server.booking.BookingService;
import com.skyflow.server.booking.dto.BookingCheckInResponse;
import com.skyflow.server.booking.dto.BookingDto;
import com.skyflow.server.booking.dto.BookingScanRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/bookings")
public class AdminBookingController {

    private final BookingService bookingService;
    private final AdminCheckInLogRepository checkInLogRepository;
    private volatile List<AdminCheckInLog> cachedLogs;

    public AdminBookingController(
            BookingService bookingService,
            AdminCheckInLogRepository checkInLogRepository) {
        this.bookingService = bookingService;
        this.checkInLogRepository = checkInLogRepository;
    }

    @GetMapping
    public ResponseEntity<List<BookingDto>> getAllBookings(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String bucket) {
        return ResponseEntity.ok(bookingService.getAllBookings(email, query, bucket));
    }

    @GetMapping("/logs")
    public ResponseEntity<List<AdminCheckInLog>> getRecentLogs() {
        List<AdminCheckInLog> current = cachedLogs;
        if (current == null) {
            synchronized (this) {
                current = cachedLogs;
                if (current == null) {
                    current = List.copyOf(checkInLogRepository.findTop30ByOrderByIdDesc());
                    cachedLogs = current;
                }
            }
        }
        return ResponseEntity.ok(current);
    }

    @PostMapping("/scan")
    public ResponseEntity<BookingCheckInResponse> scanTicket(
            @RequestBody(required = false) BookingScanRequest req) {
        if (req == null) {
            return ResponseEntity.badRequest()
                    .body(new BookingCheckInResponse(false, false, "Ticket scan payload is required.", null));
        }
        BookingCheckInResponse result = bookingService.checkInByScan(req.code(), req.flightNumber());
        if (result.success() && !result.alreadyCheckedIn() && result.booking() != null) {
            logAction(result.booking(), "QR_CHECK_IN");
        }
        return result.success()
                ? ResponseEntity.ok(result)
                : ResponseEntity.badRequest().body(result);
    }

    @PatchMapping("/{id}/check-in")
    public ResponseEntity<BookingDto> toggleCheckIn(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Boolean> body) {
        boolean checkedIn = body == null || !Boolean.FALSE.equals(body.get("checkedIn"));
        return bookingService.setCheckedIn(id, checkedIn)
                .map(dto -> {
                    logAction(dto, checkedIn ? "MANUAL_CHECK_IN" : "UNDO_CHECK_IN");
                    return ResponseEntity.ok(dto);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<BookingDto> updateBookingStatus(
            @PathVariable Long id,
            @RequestBody(required = false) FlightStatusRequest req) {
        return bookingService.updateStatus(id, req != null ? req.status() : null)
                .map(dto -> {
                    logAction(dto, "STATUS_" + dto.status().toUpperCase());
                    return ResponseEntity.ok(dto);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private void logAction(BookingDto dto, String action) {
        checkInLogRepository.save(new AdminCheckInLog(
                dto.id(),
                dto.pnr(),
                dto.flightNumber(),
                dto.passenger(),
                action,
                "chirag"));
        cachedLogs = null;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBooking(@PathVariable Long id) {
        return bookingService.deleteBooking(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
