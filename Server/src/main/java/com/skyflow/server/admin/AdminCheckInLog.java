package com.skyflow.server.admin;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "admin_checkins",
        indexes = @Index(name = "idx_admin_checkins_pnr", columnList = "pnr")
)
public class AdminCheckInLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id", nullable = false)
    private Long bookingId;

    @Column(nullable = false, length = 20)
    private String pnr;

    @Column(name = "flight_number", nullable = false, length = 30)
    private String flightNumber;

    @Column(name = "passenger_name", nullable = false)
    private String passengerName;

    @Column(nullable = false, length = 30)
    private String action;

    @Column(name = "admin_username", length = 80)
    private String adminUsername;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public AdminCheckInLog() {}

    public AdminCheckInLog(
            Long bookingId,
            String pnr,
            String flightNumber,
            String passengerName,
            String action,
            String adminUsername) {
        this.bookingId = bookingId;
        this.pnr = pnr;
        this.flightNumber = flightNumber;
        this.passengerName = passengerName;
        this.action = action;
        this.adminUsername = adminUsername;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Long getBookingId() { return bookingId; }
    public String getPnr() { return pnr; }
    public String getFlightNumber() { return flightNumber; }
    public String getPassengerName() { return passengerName; }
    public String getAction() { return action; }
    public String getAdminUsername() { return adminUsername; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
