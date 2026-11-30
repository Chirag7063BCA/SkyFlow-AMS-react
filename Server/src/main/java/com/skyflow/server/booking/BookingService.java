package com.skyflow.server.booking;

import com.skyflow.server.booking.dto.BookingDto;
import com.skyflow.server.booking.dto.BookingRequest;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;

    public BookingService(BookingRepository bookingRepository) {
        this.bookingRepository = bookingRepository;
    }

    public List<BookingDto> getBookingsByEmail(String email, String bucket) {
        if (email == null || email.isBlank()) {
            return List.of();
        }
        return bookingRepository
                .findByUserEmailIgnoreCaseOrderByIdDesc(email.trim())
                .stream()
                .filter(b -> matchesBucket(b.getStatus(), bucket))
                .map(this::toDto)
                .toList();
    }

    public List<BookingDto> getAllBookings(String email, String query, String bucket) {
        List<Booking> base = (email != null && !email.isBlank())
                ? bookingRepository.findByUserEmailIgnoreCaseOrderByIdDesc(email.trim())
                : bookingRepository.findAllByOrderByIdDesc();

        String q = (query != null && !query.isBlank())
                ? query.trim().toLowerCase(Locale.ROOT)
                : null;

        return base.stream()
                .filter(b -> matchesBucket(b.getStatus(), bucket))
                .filter(b -> q == null
                        || containsIgnoreCase(b.getPnr(), q)
                        || containsIgnoreCase(b.getUserEmail(), q)
                        || containsIgnoreCase(b.getPassengerName(), q)
                        || containsIgnoreCase(b.getFlightNumber(), q)
                        || containsIgnoreCase(b.getOriginCode(), q)
                        || containsIgnoreCase(b.getDestinationCode(), q))
                .map(this::toDto)
                .toList();
    }

    private boolean matchesBucket(String bookingStatus, String bucket) {
        if (bucket == null || bucket.isBlank()) return true;
        boolean isHistory = "completed".equalsIgnoreCase(bookingStatus)
                || "cancelled".equalsIgnoreCase(bookingStatus);
        if ("history".equalsIgnoreCase(bucket.trim())) return isHistory;
        if ("active".equalsIgnoreCase(bucket.trim())) return !isHistory;
        return true;
    }

    public Optional<BookingDto> findByPnr(String pnr) {
        if (pnr == null || pnr.isBlank()) {
            return Optional.empty();
        }
        return bookingRepository.findByPnrIgnoreCase(pnr.trim()).map(this::toDto);
    }

    public BookingDto createBooking(BookingRequest req) {
        Booking booking = new Booking();
        booking.setPnr(resolveUniquePnr(req.pnr()));
        booking.setUserEmail(normalizeEmail(req.userEmail()));
        booking.setFlightId(req.flightId());
        booking.setFlightNumber(safe(req.flightNumber(), "SF 101"));
        booking.setAirline(safe(req.airline(), "SkyFlow Air"));
        booking.setOriginCode(safe(req.originCode(), "DEL").toUpperCase(Locale.ROOT));
        booking.setOriginCity(safe(req.originCity(), "Origin"));
        booking.setOriginAirport(safe(req.originAirport(), booking.getOriginCity()));
        booking.setDestinationCode(safe(req.destinationCode(), "BOM").toUpperCase(Locale.ROOT));
        booking.setDestinationCity(safe(req.destinationCity(), "Destination"));
        booking.setDestinationAirport(safe(req.destinationAirport(), booking.getDestinationCity()));
        booking.setTravelDate(safe(req.date(), "Upcoming"));
        booking.setDepartureTime(safe(req.time(), "Scheduled"));
        booking.setTravelClass(safe(req.travelClass(), "Economy"));
        booking.setSeat(safe(req.seat(), "12A"));
        booking.setPassengerName(safe(req.passenger(), "Guest Traveller"));
        booking.setDocumentType(safe(req.documentType(), ""));
        booking.setDocumentNumber(safe(req.documentNumber(), ""));
        booking.setTravellersJson(req.travellersJson());
        booking.setContactJson(req.contactJson());
        booking.setTotalAmount(req.totalAmount());
        booking.setCurrency(safe(req.currency(), "INR").toUpperCase(Locale.ROOT));
        booking.setStatus("upcoming");

        return toDto(bookingRepository.save(booking));
    }

    public Optional<BookingDto> updateStatus(Long id, String status) {
        if (status == null || status.isBlank()) {
            return Optional.empty();
        }
        return bookingRepository.findById(id).map(b -> {
            b.setStatus(status.trim().toLowerCase(Locale.ROOT));
            return toDto(bookingRepository.save(b));
        });
    }

    public boolean deleteBooking(Long id) {
        if (!bookingRepository.existsById(id)) {
            return false;
        }
        bookingRepository.deleteById(id);
        return true;
    }

    private String resolveUniquePnr(String requested) {
        String candidate = (requested != null && !requested.isBlank())
                ? requested.trim().toUpperCase(Locale.ROOT)
                : generatePnr();

        for (int attempt = 0; attempt < 10; attempt++) {
            if (bookingRepository.findByPnrIgnoreCase(candidate).isEmpty()) {
                return candidate;
            }
            candidate = generatePnr();
        }
        return "SF" + System.currentTimeMillis() % 100000;
    }

    private String generatePnr() {
        return "SF" + ThreadLocalRandom.current().nextInt(1000, 10000);
    }

    private BookingDto toDto(Booking b) {
        String st = safe(b.getStatus(), "upcoming").toLowerCase(Locale.ROOT);
        String badge = switch (st) {
            case "cancelled" -> "CANCELLED";
            case "completed" -> "COMPLETED";
            default -> "CONFIRMED ✔";
        };
        String badgeTone = switch (st) {
            case "cancelled" -> "red";
            case "completed" -> "blue";
            default -> "green";
        };

        return new BookingDto(
                b.getId(),
                b.getPnr(),
                b.getUserEmail(),
                b.getFlightId(),
                st,
                badge,
                badgeTone,
                safe(b.getTravelClass(), "Economy"),
                new BookingDto.AirportPoint(b.getOriginCode(), b.getOriginCity(), b.getOriginAirport()),
                new BookingDto.AirportPoint(b.getDestinationCode(), b.getDestinationCity(), b.getDestinationAirport()),
                b.getTravelDate(),
                b.getDepartureTime(),
                b.getFlightNumber(),
                b.getAirline(),
                safe(b.getSeat(), "12A"),
                b.getPassengerName(),
                new BookingDto.TravelDocumentDto(
                        safe(b.getDocumentType(), ""),
                        safe(b.getDocumentNumber(), "")),
                b.getTravellersJson(),
                b.getContactJson(),
                b.getTotalAmount(),
                b.getCurrency(),
                b.getCreatedAt(),
                b.getStatusUpdatedAt(),
                b.getCompletedAt(),
                b.getCancelledAt());
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private String safe(String val, String fallback) {
        return (val != null && !val.isBlank()) ? val.trim() : fallback;
    }

    private boolean containsIgnoreCase(String value, String needleLower) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needleLower);
    }
}
