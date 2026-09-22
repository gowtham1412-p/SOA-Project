package com.starlight.booking.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public class BookingRequest {

    @NotNull(message = "userId is required")
    private Long userId;

    @NotNull(message = "roomId is required")
    private Long roomId;

    @NotNull(message = "checkInDate is required (format: YYYY-MM-DD)")
    private LocalDate checkInDate;

    @NotNull(message = "checkOutDate is required (format: YYYY-MM-DD)")
    private LocalDate checkOutDate;

    public BookingRequest() {
    }

    public BookingRequest(Long userId, Long roomId, LocalDate checkInDate, LocalDate checkOutDate) {
        this.userId = userId;
        this.roomId = roomId;
        this.checkInDate = checkInDate;
        this.checkOutDate = checkOutDate;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public Long getRoomId() {
        return roomId;
    }

    public void setRoomId(Long roomId) {
        this.roomId = roomId;
    }

    public LocalDate getCheckInDate() {
        return checkInDate;
    }

    public void setCheckInDate(LocalDate checkInDate) {
        this.checkInDate = checkInDate;
    }

    public LocalDate getCheckOutDate() {
        return checkOutDate;
    }

    public void setCheckOutDate(LocalDate checkOutDate) {
        this.checkOutDate = checkOutDate;
    }
}
