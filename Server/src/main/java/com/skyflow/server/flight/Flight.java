package com.skyflow.server.flight;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "flights",
        indexes = @Index(name = "idx_flights_status_date", columnList = "status, departure_date")
)
public class Flight {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String flightNumber;

    @Column(nullable = false)
    private String airline;

    @Column(nullable = false)
    private String originCity;

    @Column(nullable = false)
    private String destinationCity;

    @Column(nullable = false, length = 30)
    private String departureTime;

    @Column(nullable = false, length = 30)
    private String arrivalTime;

    @Column(length = 30)
    private String duration;

    @Column(nullable = false, length = 10)
    private String fromAirportCode;

    @Column(nullable = false, length = 10)
    private String toAirportCode;

    @Column(nullable = false)
    private Boolean nonStop = true;

    @Column(length = 50)
    private String status = "Scheduled";

    @Column(length = 30)
    private String fare;

    @Column(length = 10)
    private String currency;

    @Column(length = 30)
    private String tripType;

    @Column(length = 20)
    private String departureDate;

    @Column(length = 20)
    private String returnDate;

    @Column(length = 30)
    private String returnDepartureTime;

    @Column(length = 30)
    private String returnArrivalTime;

    @Column(length = 30)
    private String returnDuration;

    private Integer stops;

    @Column(columnDefinition = "TEXT")
    private String stopDetails;

    @Column(length = 80)
    private String aircraft;

    private Integer totalSeats;
    private Integer economySeats;
    private Integer premiumEconomySeats;
    private Integer businessSeats;
    private Integer firstClassSeats;

    private Integer economyFare;
    private Integer premiumEconomyFare;
    private Integer businessFare;
    private Integer firstClassFare;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "status_updated_at")
    private LocalDateTime statusUpdatedAt;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    public Flight() {}

    public Flight(String flightNumber, String airline,
                  String originCity, String destinationCity,
                  String departureTime, String arrivalTime,
                  String duration, String fromAirportCode,
                  String toAirportCode, Boolean nonStop,
                  String status, String fare) {
        this.flightNumber = flightNumber;
        this.airline = airline;
        this.originCity = originCity;
        this.destinationCity = destinationCity;
        this.departureTime = departureTime;
        this.arrivalTime = arrivalTime;
        this.duration = duration;
        this.fromAirportCode = fromAirportCode;
        this.toAirportCode = toAirportCode;
        this.nonStop = nonStop != null ? nonStop : true;
        this.stops = Boolean.TRUE.equals(this.nonStop) ? 0 : 1;
        this.status = (status != null && !status.isBlank())
                ? status : "Scheduled";
        this.fare = fare;
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) this.createdAt = now;
        if (this.statusUpdatedAt == null) this.statusUpdatedAt = now;
        if (this.status == null || this.status.isBlank()) this.status = "Scheduled";
        syncArchivedTimestamp(now);
    }

    @PreUpdate
    protected void onUpdate() {
        LocalDateTime now = LocalDateTime.now();
        this.statusUpdatedAt = now;
        syncArchivedTimestamp(now);
    }

    private void syncArchivedTimestamp(LocalDateTime now) {
        boolean isHistory = "Completed".equalsIgnoreCase(status) || "Cancelled".equalsIgnoreCase(status);
        this.archivedAt = isHistory ? (this.archivedAt != null ? this.archivedAt : now) : null;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFlightNumber() { return flightNumber; }
    public void setFlightNumber(String flightNumber) {
        this.flightNumber = flightNumber;
    }

    public String getAirline() { return airline; }
    public void setAirline(String airline) { this.airline = airline; }

    public String getOriginCity() { return originCity; }
    public void setOriginCity(String originCity) {
        this.originCity = originCity;
    }

    public String getDestinationCity() { return destinationCity; }
    public void setDestinationCity(String destinationCity) {
        this.destinationCity = destinationCity;
    }

    public String getDepartureTime() { return departureTime; }
    public void setDepartureTime(String departureTime) {
        this.departureTime = departureTime;
    }

    public String getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(String arrivalTime) {
        this.arrivalTime = arrivalTime;
    }

    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }

    public String getFromAirportCode() { return fromAirportCode; }
    public void setFromAirportCode(String fromAirportCode) {
        this.fromAirportCode = fromAirportCode;
    }

    public String getToAirportCode() { return toAirportCode; }
    public void setToAirportCode(String toAirportCode) {
        this.toAirportCode = toAirportCode;
    }

    public Boolean getNonStop() { return nonStop; }
    public void setNonStop(Boolean nonStop) { this.nonStop = nonStop; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getFare() { return fare; }
    public void setFare(String fare) { this.fare = fare; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public String getTripType() { return tripType; }
    public void setTripType(String tripType) { this.tripType = tripType; }

    public String getDepartureDate() { return departureDate; }
    public void setDepartureDate(String departureDate) {
        this.departureDate = departureDate;
    }

    public String getReturnDate() { return returnDate; }
    public void setReturnDate(String returnDate) { this.returnDate = returnDate; }

    public String getReturnDepartureTime() { return returnDepartureTime; }
    public void setReturnDepartureTime(String returnDepartureTime) {
        this.returnDepartureTime = returnDepartureTime;
    }

    public String getReturnArrivalTime() { return returnArrivalTime; }
    public void setReturnArrivalTime(String returnArrivalTime) {
        this.returnArrivalTime = returnArrivalTime;
    }

    public String getReturnDuration() { return returnDuration; }
    public void setReturnDuration(String returnDuration) {
        this.returnDuration = returnDuration;
    }

    public Integer getStops() { return stops; }
    public void setStops(Integer stops) { this.stops = stops; }

    public String getStopDetails() { return stopDetails; }
    public void setStopDetails(String stopDetails) {
        this.stopDetails = stopDetails;
    }

    public String getAircraft() { return aircraft; }
    public void setAircraft(String aircraft) { this.aircraft = aircraft; }

    public Integer getTotalSeats() { return totalSeats; }
    public void setTotalSeats(Integer totalSeats) { this.totalSeats = totalSeats; }

    public Integer getEconomySeats() { return economySeats; }
    public void setEconomySeats(Integer economySeats) {
        this.economySeats = economySeats;
    }

    public Integer getPremiumEconomySeats() { return premiumEconomySeats; }
    public void setPremiumEconomySeats(Integer premiumEconomySeats) {
        this.premiumEconomySeats = premiumEconomySeats;
    }

    public Integer getBusinessSeats() { return businessSeats; }
    public void setBusinessSeats(Integer businessSeats) {
        this.businessSeats = businessSeats;
    }

    public Integer getFirstClassSeats() { return firstClassSeats; }
    public void setFirstClassSeats(Integer firstClassSeats) {
        this.firstClassSeats = firstClassSeats;
    }

    public Integer getEconomyFare() { return economyFare; }
    public void setEconomyFare(Integer economyFare) {
        this.economyFare = economyFare;
    }

    public Integer getPremiumEconomyFare() { return premiumEconomyFare; }
    public void setPremiumEconomyFare(Integer premiumEconomyFare) {
        this.premiumEconomyFare = premiumEconomyFare;
    }

    public Integer getBusinessFare() { return businessFare; }
    public void setBusinessFare(Integer businessFare) {
        this.businessFare = businessFare;
    }

    public Integer getFirstClassFare() { return firstClassFare; }
    public void setFirstClassFare(Integer firstClassFare) {
        this.firstClassFare = firstClassFare;
    }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getStatusUpdatedAt() { return statusUpdatedAt; }
    public void setStatusUpdatedAt(LocalDateTime statusUpdatedAt) { this.statusUpdatedAt = statusUpdatedAt; }

    public LocalDateTime getArchivedAt() { return archivedAt; }
    public void setArchivedAt(LocalDateTime archivedAt) { this.archivedAt = archivedAt; }
}
