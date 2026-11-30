package com.skyflow.server.admin.dto;

import com.skyflow.server.flight.Flight;

public record FlightResponse(
        boolean success,
        String message,
        Flight flight
) {}
