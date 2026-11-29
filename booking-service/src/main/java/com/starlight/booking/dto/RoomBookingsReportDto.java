package com.starlight.booking.dto;

import java.util.ArrayList;
import java.util.List;

public class RoomBookingsReportDto {

    private Long roomId;
    private String roomType;
    private String location;
    private Double price;
    private String availabilityStatus;
    private long totalBookings;
    private long confirmedCount;
    private long cancelledCount;
    private List<BookingResponse> confirmedBookings = new ArrayList<>();
    private List<BookingResponse> cancelledBookings = new ArrayList<>();

    public RoomBookingsReportDto() {
    }

    public RoomBookingsReportDto(Long roomId, String roomType, String location, Double price, String availabilityStatus) {
        this.roomId = roomId;
        this.roomType = roomType;
        this.location = location;
        this.price = price;
        this.availabilityStatus = availabilityStatus;
    }

    public Long getRoomId() {
        return roomId;
    }

    public void setRoomId(Long roomId) {
        this.roomId = roomId;
    }

    public String getRoomType() {
        return roomType;
    }

    public void setRoomType(String roomType) {
        this.roomType = roomType;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public String getAvailabilityStatus() {
        return availabilityStatus;
    }

    public void setAvailabilityStatus(String availabilityStatus) {
        this.availabilityStatus = availabilityStatus;
    }

    public long getTotalBookings() {
        return totalBookings;
    }

    public void setTotalBookings(long totalBookings) {
        this.totalBookings = totalBookings;
    }

    public long getConfirmedCount() {
        return confirmedCount;
    }

    public void setConfirmedCount(long confirmedCount) {
        this.confirmedCount = confirmedCount;
    }

    public long getCancelledCount() {
        return cancelledCount;
    }

    public void setCancelledCount(long cancelledCount) {
        this.cancelledCount = cancelledCount;
    }

    public List<BookingResponse> getConfirmedBookings() {
        return confirmedBookings;
    }

    public void setConfirmedBookings(List<BookingResponse> confirmedBookings) {
        this.confirmedBookings = confirmedBookings;
    }

    public List<BookingResponse> getCancelledBookings() {
        return cancelledBookings;
    }

    public void setCancelledBookings(List<BookingResponse> cancelledBookings) {
        this.cancelledBookings = cancelledBookings;
    }
}
