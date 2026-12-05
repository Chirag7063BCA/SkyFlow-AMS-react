package com.skyflow.server.booking;

import com.skyflow.server.booking.dto.BookingCheckInResponse;
import com.skyflow.server.booking.dto.BookingDto;
import com.skyflow.server.booking.dto.BookingRequest;
import com.skyflow.server.flight.Flight;
import com.skyflow.server.flight.FlightCatalogService;
import com.skyflow.server.flight.FlightRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class BookingService {

    private static final List<DateTimeFormatter> TRAVEL_DATE_FORMATS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE,
            DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("EEE, dd MMM yyyy", Locale.ENGLISH)
    );
    private static final String[] SEAT_LETTERS = {"A", "B", "C", "D", "E", "F"};

    private final BookingRepository bookingRepository;
    private final FlightRepository flightRepository;
    private final FlightCatalogService flightCatalogService;
    private volatile List<BookingDto> cachedBookingDtos;
    private volatile LocalDate cachedDtosDate;

    public BookingService(
            BookingRepository bookingRepository,
            FlightRepository flightRepository,
            FlightCatalogService flightCatalogService) {
        this.bookingRepository = bookingRepository;
        this.flightRepository = flightRepository;
        this.flightCatalogService = flightCatalogService;
    }

    public List<BookingDto> getCachedBookings() {
        LocalDate today = LocalDate.now();
        List<BookingDto> current = cachedBookingDtos;
        if (current == null || !today.equals(cachedDtosDate)) {
            synchronized (this) {
                current = cachedBookingDtos;
                if (current == null || !today.equals(cachedDtosDate)) {
                    current = bookingRepository.findAllByOrderByIdDesc().stream()
                            .map(this::toDto)
                            .toList();
                    cachedBookingDtos = current;
                    cachedDtosDate = today;
                }
            }
        }
        return current;
    }

    public void invalidateCache() {
        cachedBookingDtos = null;
    }

    public List<BookingDto> getBookingsByEmail(String email, String bucket) {
        if (email == null || email.isBlank()) return List.of();
        String target = email.trim();
        return getCachedBookings().stream()
                .filter(dto -> target.equalsIgnoreCase(dto.userEmail()))
                .filter(dto -> matchesBucket(dto.status(), bucket))
                .toList();
    }

    public List<BookingDto> getAllBookings(String email, String query, String bucket) {
        String targetEmail = (email != null && !email.isBlank()) ? email.trim() : null;
        String q = (query != null && !query.isBlank())
                ? query.trim().toLowerCase(Locale.ROOT)
                : null;

        return getCachedBookings().stream()
                .filter(dto -> targetEmail == null || targetEmail.equalsIgnoreCase(dto.userEmail()))
                .filter(dto -> matchesBucket(dto.status(), bucket))
                .filter(dto -> q == null
                        || containsIgnoreCase(dto.pnr(), q)
                        || containsIgnoreCase(dto.userEmail(), q)
                        || containsIgnoreCase(dto.passenger(), q)
                        || containsIgnoreCase(dto.flightNumber(), q)
                        || containsIgnoreCase(dto.origin().code(), q)
                        || containsIgnoreCase(dto.destination().code(), q))
                .toList();
    }

    public Optional<BookingDto> findByPnr(String pnr) {
        if (pnr == null || pnr.isBlank()) return Optional.empty();
        String target = pnr.trim();
        return getCachedBookings().stream()
                .filter(dto -> target.equalsIgnoreCase(dto.pnr()))
                .findFirst();
    }

    @Transactional
    public BookingDto createBooking(BookingRequest req) {
        String flightNumber = safe(req.flightNumber(), "SF 101");
        String travelDate = safe(req.date(), "Upcoming");
        int seatsNeeded = req.seatCount() != null && req.seatCount() > 0 ? req.seatCount() : 1;

        Booking booking = new Booking();
        booking.setPnr(resolveUniquePnr(req.pnr()));
        booking.setUserEmail(normalizeEmail(req.userEmail()));
        booking.setFlightId(req.flightId());
        booking.setFlightNumber(flightNumber);
        booking.setAirline(safe(req.airline(), "SkyFlow Air"));
        booking.setOriginCode(safe(req.originCode(), "DEL").toUpperCase(Locale.ROOT));
        booking.setOriginCity(safe(req.originCity(), "Origin"));
        booking.setOriginAirport(safe(req.originAirport(), booking.getOriginCity()));
        booking.setDestinationCode(safe(req.destinationCode(), "BOM").toUpperCase(Locale.ROOT));
        booking.setDestinationCity(safe(req.destinationCity(), "Destination"));
        booking.setDestinationAirport(safe(req.destinationAirport(), booking.getDestinationCity()));
        booking.setTravelDate(travelDate);
        booking.setDepartureTime(safe(req.time(), "Scheduled"));
        booking.setTravelClass(safe(req.travelClass(), "Economy"));
        booking.setSeat(assignSeat(req.seat(), flightNumber, travelDate));
        booking.setPassengerName(safe(req.passenger(), "Guest Traveller"));
        booking.setDocumentType(safe(req.documentType(), ""));
        booking.setDocumentNumber(safe(req.documentNumber(), ""));
        booking.setTravellersJson(req.travellersJson());
        booking.setContactJson(req.contactJson());
        booking.setTotalAmount(req.totalAmount());
        booking.setCurrency(safe(req.currency(), "INR").toUpperCase(Locale.ROOT));
        booking.setStatus("upcoming");
        booking.setCheckedIn(false);

        decrementFlightSeats(req.flightId(), flightNumber, booking.getTravelClass(), seatsNeeded);
        Booking saved = bookingRepository.save(booking);
        invalidateCache();
        return toDto(saved);
    }

    @Transactional
    public BookingCheckInResponse checkInByScan(String rawCode, String expectedFlightNumber) {
        String pnr = extractPnr(rawCode);
        if (pnr == null) {
            return new BookingCheckInResponse(false, false, "Enter or scan a valid PNR or QR ticket.", null);
        }

        Optional<Booking> foundOpt = bookingRepository.findByPnrIgnoreCase(pnr);
        if (foundOpt.isEmpty()) {
            return new BookingCheckInResponse(false, false, "No booking found for PNR " + pnr + ".", null);
        }

        Booking booking = foundOpt.get();
        String expected = expectedFlightNumber != null ? expectedFlightNumber.trim() : "";
        if (!expected.isEmpty() && !expected.equalsIgnoreCase(safe(booking.getFlightNumber(), ""))) {
            return new BookingCheckInResponse(
                    false,
                    false,
                    "Ticket " + pnr + " belongs to flight " + booking.getFlightNumber() + ", not " + expected + ".",
                    toDto(booking));
        }

        if ("cancelled".equalsIgnoreCase(booking.getStatus())) {
            return new BookingCheckInResponse(false, false, "Ticket " + pnr + " is cancelled.", toDto(booking));
        }

        if (Boolean.TRUE.equals(booking.getCheckedIn())) {
            return new BookingCheckInResponse(
                    true,
                    true,
                    booking.getPassengerName() + " (" + pnr + ") is already checked in.",
                    toDto(booking));
        }

        booking.setCheckedIn(true);
        booking.setCheckedInAt(LocalDateTime.now());
        Booking saved = bookingRepository.save(booking);
        invalidateCache();
        return new BookingCheckInResponse(
                true,
                false,
                booking.getPassengerName() + " (" + pnr + ") checked in successfully!",
                toDto(saved));
    }

    public Optional<BookingDto> setCheckedIn(Long id, boolean checkedIn) {
        return bookingRepository.findById(id).map(b -> {
            b.setCheckedIn(checkedIn);
            b.setCheckedInAt(checkedIn ? LocalDateTime.now() : null);
            Booking saved = bookingRepository.save(b);
            invalidateCache();
            return toDto(saved);
        });
    }

    public Optional<BookingDto> updateStatus(Long id, String status) {
        if (status == null || status.isBlank()) return Optional.empty();
        return bookingRepository.findById(id).map(b -> {
            b.setStatus(status.trim().toLowerCase(Locale.ROOT));
            Booking saved = bookingRepository.save(b);
            invalidateCache();
            return toDto(saved);
        });
    }

    public boolean deleteBooking(Long id) {
        if (!bookingRepository.existsById(id)) return false;
        bookingRepository.deleteById(id);
        invalidateCache();
        return true;
    }

    private void decrementFlightSeats(Long flightId, String flightNumber, String travelClass, int count) {
        Optional<Flight> flightOpt = flightId != null
                ? flightRepository.findById(flightId)
                : flightRepository.findByFlightNumberIgnoreCase(flightNumber);

        flightOpt.ifPresent(flight -> {
            if (flight.getTotalSeats() != null) {
                flight.setTotalSeats(Math.max(0, flight.getTotalSeats() - count));
            }
            String cabin = travelClass.toLowerCase(Locale.ROOT);
            if (cabin.contains("first") && flight.getFirstClassSeats() != null) {
                flight.setFirstClassSeats(Math.max(0, flight.getFirstClassSeats() - count));
            } else if (cabin.contains("business") && flight.getBusinessSeats() != null) {
                flight.setBusinessSeats(Math.max(0, flight.getBusinessSeats() - count));
            } else if (cabin.contains("premium") && flight.getPremiumEconomySeats() != null) {
                flight.setPremiumEconomySeats(Math.max(0, flight.getPremiumEconomySeats() - count));
            } else if (flight.getEconomySeats() != null) {
                flight.setEconomySeats(Math.max(0, flight.getEconomySeats() - count));
            }
            flightRepository.save(flight);
            flightCatalogService.invalidateCache();
        });
    }

    private String assignSeat(String requestedSeat, String flightNumber, String travelDate) {
        if (requestedSeat != null && !requestedSeat.isBlank() && !"12A".equalsIgnoreCase(requestedSeat.trim())) {
            return requestedSeat.trim().toUpperCase(Locale.ROOT);
        }
        long existingCount = bookingRepository.countByFlightNumberIgnoreCaseAndTravelDate(flightNumber, travelDate);
        long row = 12 + (existingCount / SEAT_LETTERS.length);
        String letter = SEAT_LETTERS[(int) (existingCount % SEAT_LETTERS.length)];
        return row + letter;
    }

    private String extractPnr(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String text = raw.trim();

        int qIdx = text.indexOf("?t=");
        if (qIdx < 0) qIdx = text.indexOf("&t=");
        if (qIdx >= 0) {
            text = text.substring(qIdx + 3);
            int amp = text.indexOf('&');
            if (amp >= 0) text = text.substring(0, amp);
            text = URLDecoder.decode(text, StandardCharsets.UTF_8);
        } else {
            int pnrIdx = text.indexOf("pnr=");
            if (pnrIdx >= 0) {
                text = text.substring(pnrIdx + 4);
                int amp = text.indexOf('&');
                if (amp >= 0) text = text.substring(0, amp);
            }
        }

        if (text.contains("~")) {
            text = text.split("~")[0];
        }
        String cleaned = text.trim().toUpperCase(Locale.ROOT);
        return cleaned.isEmpty() ? null : cleaned;
    }

    private boolean matchesBucket(String bookingStatus, String bucket) {
        if (bucket == null || bucket.isBlank()) return true;
        boolean isHistory = "completed".equalsIgnoreCase(bookingStatus)
                || "cancelled".equalsIgnoreCase(bookingStatus)
                || "missed".equalsIgnoreCase(bookingStatus);
        if ("history".equalsIgnoreCase(bucket.trim())) return isHistory;
        if ("active".equalsIgnoreCase(bucket.trim())) return !isHistory;
        return true;
    }

    private String resolveUniquePnr(String requested) {
        String candidate = (requested != null && !requested.isBlank())
                ? requested.trim().toUpperCase(Locale.ROOT)
                : generatePnr();

        for (int attempt = 0; attempt < 10; attempt++) {
            if (bookingRepository.findByPnrIgnoreCase(candidate).isEmpty()) return candidate;
            candidate = generatePnr();
        }
        return "SF" + System.currentTimeMillis() % 100000;
    }

    private String generatePnr() {
        return "SF" + ThreadLocalRandom.current().nextInt(1000, 10000);
    }

    private String resolveEffectiveStatus(Booking b) {
        String stored = safe(b.getStatus(), "upcoming").toLowerCase(Locale.ROOT);
        if (!"upcoming".equals(stored)) return stored;

        Flight linked = b.getFlightId() != null
                ? flightCatalogService.findById(b.getFlightId()).orElse(null)
                : null;
        if (linked != null) {
            if ("Cancelled".equalsIgnoreCase(linked.getStatus())) return "cancelled";
            if ("Completed".equalsIgnoreCase(linked.getStatus())) {
                return Boolean.TRUE.equals(b.getCheckedIn()) ? "completed" : "missed";
            }
        }

        if (isDatePast(b.getTravelDate())) {
            return Boolean.TRUE.equals(b.getCheckedIn()) ? "completed" : "missed";
        }
        return "upcoming";
    }

    private boolean isDatePast(String rawDate) {
        if (rawDate == null || rawDate.isBlank()) return false;
        String clean = rawDate.trim();
        for (DateTimeFormatter fmt : TRAVEL_DATE_FORMATS) {
            try {
                return LocalDate.parse(clean, fmt).isBefore(LocalDate.now());
            } catch (DateTimeParseException ignored) {
                // try next format
            }
        }
        return false;
    }

    private BookingDto toDto(Booking b) {
        String effectiveStatus = resolveEffectiveStatus(b);
        boolean isCheckedIn = Boolean.TRUE.equals(b.getCheckedIn());

        String badge = switch (effectiveStatus) {
            case "cancelled" -> "CANCELLED";
            case "missed" -> "MISSED FLIGHT";
            case "completed" -> "COMPLETED ✔";
            default -> isCheckedIn ? "CHECKED IN ✔" : "CONFIRMED ✔";
        };
        String badgeTone = switch (effectiveStatus) {
            case "cancelled" -> "red-text";
            case "missed" -> "orange-text";
            default -> "green";
        };

        return new BookingDto(
                b.getId(),
                b.getPnr(),
                b.getUserEmail(),
                b.getFlightId(),
                effectiveStatus,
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
                isCheckedIn,
                b.getCheckedInAt(),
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
