package com.starlight.booking.dto;

import java.time.LocalDate;

public class BookingResponse {

    private Long bookingId;
    private Long userId;
    private Long roomId;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;
    private String status;
    private String message;
    private String customerName;
    private String customerEmail;
    private String roomType;
    private Double roomPrice;
    private String location;

    public BookingResponse() {
    }

    public BookingResponse(Long bookingId, Long userId, Long roomId, LocalDate checkInDate, LocalDate checkOutDate, String status, String message) {
        this.bookingId = bookingId;
        this.userId = userId;
        this.roomId = roomId;
        this.checkInDate = checkInDate;
        this.checkOutDate = checkOutDate;
        this.status = status;
        this.message = message;
    }

    public BookingResponse(Long bookingId, Long userId, Long roomId, LocalDate checkInDate, LocalDate checkOutDate,
                           String status, String customerName, String customerEmail, String roomType, Double roomPrice) {
        this.bookingId = bookingId;
        this.userId = userId;
        this.roomId = roomId;
        this.checkInDate = checkInDate;
        this.checkOutDate = checkOutDate;
        this.status = status;
        this.customerName = customerName;
        this.customerEmail = customerEmail;
        this.roomType = roomType;
        this.roomPrice = roomPrice;
    }

    public BookingResponse(Long bookingId, Long userId, Long roomId, LocalDate checkInDate, LocalDate checkOutDate,
                           String status, String customerName, String customerEmail, String roomType, Double roomPrice, String location) {
        this.bookingId = bookingId;
        this.userId = userId;
        this.roomId = roomId;
        this.checkInDate = checkInDate;
        this.checkOutDate = checkOutDate;
        this.status = status;
        this.customerName = customerName;
        this.customerEmail = customerEmail;
        this.roomType = roomType;
        this.roomPrice = roomPrice;
        this.location = location;
    }

    public Long getBookingId() {
        return bookingId;
    }

    public void setBookingId(Long bookingId) {
        this.bookingId = bookingId;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerEmail() {
        return customerEmail;
    }

    public void setCustomerEmail(String customerEmail) {
        this.customerEmail = customerEmail;
    }

    public String getRoomType() {
        return roomType;
    }

    public void setRoomType(String roomType) {
        this.roomType = roomType;
    }

    public Double getRoomPrice() {
        return roomPrice;
    }

    public void setRoomPrice(Double roomPrice) {
        this.roomPrice = roomPrice;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }
}
