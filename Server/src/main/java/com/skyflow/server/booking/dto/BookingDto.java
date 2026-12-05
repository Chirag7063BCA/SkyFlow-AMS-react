package com.skyflow.server.booking.dto;

import java.time.LocalDateTime;

public record BookingDto(
        Long id,
        String pnr,
        String userEmail,
        Long flightId,
        String status,
        String badge,
        String badgeTone,
        String travelClass,
        AirportPoint origin,
        AirportPoint destination,
        String date,
        String time,
        String flightNumber,
        String airline,
        String seat,
        String passenger,
        TravelDocumentDto travelDocument,
        String travellersJson,
        String contactJson,
        Double totalAmount,
        String currency,
        Boolean checkedIn,
        LocalDateTime checkedInAt,
        LocalDateTime createdAt,
        LocalDateTime statusUpdatedAt,
        LocalDateTime completedAt,
        LocalDateTime cancelledAt
) {
    public record AirportPoint(String code, String city, String airport) {}
    public record TravelDocumentDto(String type, String number) {}
}
