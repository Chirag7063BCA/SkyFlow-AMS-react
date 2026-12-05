package com.skyflow.server.booking.dto;

public record BookingCheckInResponse(
        boolean success,
        boolean alreadyCheckedIn,
        String message,
        BookingDto booking
) {}
