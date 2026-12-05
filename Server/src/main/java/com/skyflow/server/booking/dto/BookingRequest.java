package com.skyflow.server.booking.dto;

public record BookingRequest(
        String pnr,
        String userEmail,
        Long flightId,
        String flightNumber,
        String airline,
        String originCode,
        String originCity,
        String originAirport,
        String destinationCode,
        String destinationCity,
        String destinationAirport,
        String date,
        String time,
        String travelClass,
        String seat,
        Integer seatCount,
        String passenger,
        String documentType,
        String documentNumber,
        String travellersJson,
        String contactJson,
        Double totalAmount,
        String currency
) {}
