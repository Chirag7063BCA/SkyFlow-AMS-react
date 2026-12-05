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
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class BookingService {

    private static final List<DateTimeFormatter> TRAVEL_DATE_FORMATS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE,
            DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("EEE, dd MMM yyyy", Locale.ENGLISH));
    private static final String[] ECONOMY_LETTERS = { "A", "B", "C", "D", "E", "F" };
    private static final String[] PREMIUM_CABIN_LETTERS = { "A", "C", "D", "F" };
    private static final Map<String, Double> CURRENCY_RATES = Map.of(
            "INR", 83.5,
            "USD", 1.0,
            "EUR", 0.92,
            "GBP", 0.79,
            "AED", 3.67,
            "JPY", 155.0);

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
        if (email == null || email.isBlank())
            return List.of();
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
        if (pnr == null || pnr.isBlank())
            return Optional.empty();
        String target = pnr.trim();
        return getCachedBookings().stream()
                .filter(dto -> target.equalsIgnoreCase(dto.pnr()))
                .findFirst();
    }

    public Optional<BookingDto> findByPaymentRef(String paymentRef) {
        if (paymentRef == null || paymentRef.isBlank())
            return Optional.empty();
        return bookingRepository.findByPaymentRef(paymentRef.trim()).map(this::toDto);
    }

    @Transactional
    public BookingDto createBooking(BookingRequest req) {
        return createBooking(req, null);
    }

    @Transactional
    public BookingDto createBooking(BookingRequest req, String paymentRef) {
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
        booking.setSeat(assignSeat(req.seat(), flightNumber, travelDate, booking.getTravelClass(), seatsNeeded));
        booking.setPassengerName(safe(req.passenger(), "Guest Traveller"));
        booking.setDocumentType(safe(req.documentType(), ""));
        booking.setDocumentNumber(safe(req.documentNumber(), ""));
        booking.setTravellersJson(req.travellersJson());
        booking.setContactJson(req.contactJson());
        booking.setTotalAmount(req.totalAmount());
        booking.setCurrency(safe(req.currency(), "INR").toUpperCase(Locale.ROOT));
        booking.setPaymentRef(paymentRef != null && !paymentRef.isBlank() ? paymentRef.trim() : null);
        booking.setStatus("upcoming");
        booking.setCheckedIn(false);

        reserveFlightSeats(req.flightId(), flightNumber, booking.getTravelClass(), seatsNeeded);
        Booking saved = bookingRepository.save(booking);
        BookingDto dto = toDto(saved);
        prependToCache(dto);
        return dto;
    }

    private synchronized void prependToCache(BookingDto dto) {
        List<BookingDto> current = cachedBookingDtos;
        if (current != null && LocalDate.now().equals(cachedDtosDate)) {
            List<BookingDto> updated = new ArrayList<>(current.size() + 1);
            updated.add(dto);
            updated.addAll(current);
            cachedBookingDtos = List.copyOf(updated);
        } else {
            cachedBookingDtos = null;
        }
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
        if (status == null || status.isBlank())
            return Optional.empty();
        return bookingRepository.findById(id).map(b -> {
            b.setStatus(status.trim().toLowerCase(Locale.ROOT));
            Booking saved = bookingRepository.save(b);
            invalidateCache();
            return toDto(saved);
        });
    }

    public boolean deleteBooking(Long id) {
        if (!bookingRepository.existsById(id))
            return false;
        bookingRepository.deleteById(id);
        invalidateCache();
        return true;
    }

    public BookingRequest verifyAndNormalizeRequest(BookingRequest req) {
        DocumentValidator.validateBookingDocuments(
                req.documentType(), req.documentNumber(), req.travellersJson());
        int seatsNeeded = req.seatCount() != null && req.seatCount() > 0 ? req.seatCount() : 1;
        String travelClass = safe(req.travelClass(), "Economy");
        String targetCurrency = safe(req.currency(), "INR").toUpperCase(Locale.ROOT);
        Double rate = CURRENCY_RATES.get(targetCurrency);
        if (rate == null) {
            throw new IllegalArgumentException("Unsupported payment currency: " + targetCurrency);
        }

        Optional<Flight> flightOpt = findFlight(req.flightId(), req.flightNumber());

        if (flightOpt.isEmpty()) {
            if (req.totalAmount() == null || req.totalAmount() <= 0) {
                throw new IllegalArgumentException("Booking total amount must be greater than zero.");
            }
            return req;
        }

        Flight flight = flightOpt.get();
        validateFlightAndSeats(flight, travelClass, seatsNeeded);

        String cabin = travelClass.toLowerCase(Locale.ROOT);
        Integer cabinFare = cabin.contains("first") ? flight.getFirstClassFare()
                : cabin.contains("business") ? flight.getBusinessFare()
                        : cabin.contains("premium") ? flight.getPremiumEconomyFare()
                                : flight.getEconomyFare();
        double baseFare = cabinFare != null ? cabinFare : parseFareNumber(flight.getFare());
        if (baseFare <= 0) {
            throw new IllegalStateException("Flight fare is unavailable for " + flight.getFlightNumber() + ".");
        }

        boolean sourceInr = "INR".equalsIgnoreCase(flight.getCurrency())
                || (flight.getFare() != null && flight.getFare().trim().startsWith("₹"));
        double fareInUsd = sourceInr ? (baseFare / 83.5) : baseFare;
        double authoritativeTotal = Math.round(fareInUsd * rate) * (double) seatsNeeded;

        return new BookingRequest(
                req.pnr(),
                req.userEmail(),
                flight.getId(),
                flight.getFlightNumber(),
                flight.getAirline(),
                flight.getFromAirportCode(),
                flight.getOriginCity(),
                req.originAirport(),
                flight.getToAirportCode(),
                flight.getDestinationCity(),
                req.destinationAirport(),
                req.date(),
                safe(flight.getDepartureTime(), safe(req.time(), "Scheduled")),
                travelClass,
                req.seat(),
                seatsNeeded,
                req.passenger(),
                req.documentType(),
                req.documentNumber(),
                req.travellersJson(),
                req.contactJson(),
                authoritativeTotal,
                targetCurrency);
    }

    private double parseFareNumber(String rawFare) {
        if (rawFare == null || rawFare.isBlank())
            return 0;
        String digits = rawFare.replaceAll("[^0-9]", "");
        if (digits.isEmpty())
            return 0;
        try {
            return Double.parseDouble(digits);
        } catch (NumberFormatException ex) {
            return 0;
        }
    }

    private Optional<Flight> findFlight(Long flightId, String flightNumber) {
        return flightId != null
                ? flightRepository.findById(flightId)
                : flightRepository.findByFlightNumberIgnoreCase(safe(flightNumber, ""));
    }

    private void validateFlightAndSeats(Flight flight, String travelClass, int count) {
        String status = safe(flight.getStatus(), "Scheduled");
        if (flightCatalogService.isFlightEnded(status, null)) {
            throw new IllegalStateException(
                    "Flight " + flight.getFlightNumber() + " is " + status + " and cannot be booked.");
        }

        String cabin = travelClass != null ? travelClass.toLowerCase(Locale.ROOT) : "economy";
        Integer cabinSeats = getCabinSeats(flight, cabin);
        Integer available = cabinSeats != null ? cabinSeats : flight.getTotalSeats();
        if (available != null && available < count) {
            throw new IllegalStateException(
                    available <= 0
                            ? "No seats remaining in " + travelClass + " on " + flight.getFlightNumber() + "."
                            : "Only " + available + " seat(s) remaining in " + travelClass + " on "
                                    + flight.getFlightNumber() + ".");
        }
    }

    private void reserveFlightSeats(Long flightId, String flightNumber, String travelClass, int count) {
        Optional<Flight> flightOpt = findFlight(flightId, flightNumber);

        if (flightOpt.isEmpty())
            return;
        Flight flight = flightOpt.get();
        validateFlightAndSeats(flight, travelClass, count);

        String cabin = travelClass.toLowerCase(Locale.ROOT);

        if (flight.getTotalSeats() != null) {
            flight.setTotalSeats(Math.max(0, flight.getTotalSeats() - count));
        }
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
    }

    private Integer getCabinSeats(Flight flight, String cabinLower) {
        if (cabinLower.contains("first"))
            return flight.getFirstClassSeats();
        if (cabinLower.contains("business"))
            return flight.getBusinessSeats();
        if (cabinLower.contains("premium"))
            return flight.getPremiumEconomySeats();
        return flight.getEconomySeats();
    }

    private String assignSeat(
            String requestedSeat,
            String flightNumber,
            String travelDate,
            String travelClass,
            int seatsNeeded) {
        if (requestedSeat != null && !requestedSeat.isBlank() && !"12A".equalsIgnoreCase(requestedSeat.trim())) {
            return requestedSeat.trim().toUpperCase(Locale.ROOT);
        }

        Set<String> taken = getTakenSeats(flightNumber, travelDate);
        String cabin = travelClass != null ? travelClass.toLowerCase(Locale.ROOT) : "economy";

        int startRow = cabin.contains("first") ? 1
                : cabin.contains("business") ? 4 : cabin.contains("premium") ? 9 : 13;
        int endRow = cabin.contains("first") ? 3 : cabin.contains("business") ? 8 : cabin.contains("premium") ? 12 : 36;
        String[] letters = (cabin.contains("first") || cabin.contains("business"))
                ? PREMIUM_CABIN_LETTERS
                : ECONOMY_LETTERS;

        List<Integer> rows = new ArrayList<>();
        for (int r = startRow; r <= endRow; r++)
            rows.add(r);
        Collections.shuffle(rows, ThreadLocalRandom.current());

        List<String> picked = new ArrayList<>();
        for (int r : rows) {
            for (String letter : letters) {
                String seat = r + letter;
                if (taken.add(seat)) {
                    picked.add(seat);
                    if (picked.size() == seatsNeeded)
                        return String.join(", ", picked);
                }
            }
        }

        for (int r = 37; r <= 60 && picked.size() < seatsNeeded; r++) {
            for (String letter : letters) {
                String seat = r + letter;
                if (taken.add(seat)) {
                    picked.add(seat);
                    if (picked.size() == seatsNeeded)
                        break;
                }
            }
        }
        return picked.isEmpty() ? "14A" : String.join(", ", picked);
    }

    private Set<String> getTakenSeats(String flightNumber, String travelDate) {
        Set<String> taken = new HashSet<>();
        for (Booking b : bookingRepository.findByFlightNumberIgnoreCaseAndTravelDate(flightNumber, travelDate)) {
            if ("cancelled".equalsIgnoreCase(b.getStatus()) || b.getSeat() == null)
                continue;
            for (String part : b.getSeat().split(",")) {
                String seat = part.trim().toUpperCase(Locale.ROOT);
                if (!seat.isEmpty())
                    taken.add(seat);
            }
        }
        return taken;
    }

    private String extractPnr(String raw) {
        if (raw == null || raw.isBlank())
            return null;
        String text = raw.trim();

        int qIdx = text.indexOf("?t=");
        if (qIdx < 0)
            qIdx = text.indexOf("&t=");
        if (qIdx >= 0) {
            text = text.substring(qIdx + 3);
            int amp = text.indexOf('&');
            if (amp >= 0)
                text = text.substring(0, amp);
            text = URLDecoder.decode(text, StandardCharsets.UTF_8);
        } else {
            int pnrIdx = text.indexOf("pnr=");
            if (pnrIdx >= 0) {
                text = text.substring(pnrIdx + 4);
                int amp = text.indexOf('&');
                if (amp >= 0)
                    text = text.substring(0, amp);
            }
        }

        if (text.contains("~")) {
            text = text.split("~")[0];
        }
        String cleaned = text.trim().toUpperCase(Locale.ROOT);
        return cleaned.isEmpty() ? null : cleaned;
    }

    private boolean matchesBucket(String bookingStatus, String bucket) {
        if (bucket == null || bucket.isBlank())
            return true;
        boolean isHistory = "completed".equalsIgnoreCase(bookingStatus)
                || "cancelled".equalsIgnoreCase(bookingStatus)
                || "missed".equalsIgnoreCase(bookingStatus);
        if ("history".equalsIgnoreCase(bucket.trim()))
            return isHistory;
        if ("active".equalsIgnoreCase(bucket.trim()))
            return !isHistory;
        return true;
    }

    private String resolveUniquePnr(String requested) {
        String candidate = (requested != null && !requested.isBlank())
                ? requested.trim().toUpperCase(Locale.ROOT)
                : generatePnr();

        for (int attempt = 0; attempt < 10; attempt++) {
            if (bookingRepository.findByPnrIgnoreCase(candidate).isEmpty())
                return candidate;
            candidate = generatePnr();
        }
        return "SF" + System.currentTimeMillis() % 100000;
    }

    private String generatePnr() {
        return "SF" + ThreadLocalRandom.current().nextInt(1000, 10000);
    }

    private String resolveEffectiveStatus(Booking b) {
        String stored = safe(b.getStatus(), "upcoming").toLowerCase(Locale.ROOT);
        if (!"upcoming".equals(stored))
            return stored;

        Flight linked = b.getFlightId() != null
                ? flightCatalogService.findById(b.getFlightId()).orElse(null)
                : null;
        if (linked != null) {
            if ("Cancelled".equalsIgnoreCase(linked.getStatus()))
                return "cancelled";
            if (flightCatalogService.isFlightEnded(linked.getStatus(), null)) {
                return Boolean.TRUE.equals(b.getCheckedIn()) ? "completed" : "missed";
            }
        }

        if (isDatePast(b.getTravelDate())) {
            return Boolean.TRUE.equals(b.getCheckedIn()) ? "completed" : "missed";
        }
        return "upcoming";
    }

    private boolean isDatePast(String rawDate) {
        if (rawDate == null || rawDate.isBlank())
            return false;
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
