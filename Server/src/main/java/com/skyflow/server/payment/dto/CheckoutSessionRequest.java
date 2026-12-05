package com.skyflow.server.payment.dto;

import com.skyflow.server.booking.dto.BookingRequest;

public record CheckoutSessionRequest(
        BookingRequest booking,
        String origin
) {}
