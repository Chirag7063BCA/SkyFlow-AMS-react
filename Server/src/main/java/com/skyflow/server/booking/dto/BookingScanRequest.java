package com.skyflow.server.booking.dto;

public record BookingScanRequest(
        String code,
        String flightNumber
) {}
