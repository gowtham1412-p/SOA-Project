package com.starlight.booking.dto;

import java.util.ArrayList;
import java.util.List;

public class LocationBookingsReportDto {

    private String location;
    private long totalBookings;
    private long confirmedCount;
    private long cancelledCount;
    private List<BookingResponse> bookings = new ArrayList<>();

    public LocationBookingsReportDto() {
    }

    public LocationBookingsReportDto(String location, long totalBookings, long confirmedCount, long cancelledCount) {
        this.location = location;
        this.totalBookings = totalBookings;
        this.confirmedCount = confirmedCount;
        this.cancelledCount = cancelledCount;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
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

    public List<BookingResponse> getBookings() {
        return bookings;
    }

    public void setBookings(List<BookingResponse> bookings) {
        this.bookings = bookings;
    }
}
