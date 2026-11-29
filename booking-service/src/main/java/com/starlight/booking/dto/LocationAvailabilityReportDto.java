package com.starlight.booking.dto;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class LocationAvailabilityReportDto {

    private String location;
    private int totalRooms;
    private int availableRooms;
    private int bookedRooms;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;
    private List<RoomAvailabilityDetailDto> rooms = new ArrayList<>();

    public LocationAvailabilityReportDto() {
    }

    public LocationAvailabilityReportDto(String location, int totalRooms, int availableRooms, int bookedRooms,
                                        LocalDate checkInDate, LocalDate checkOutDate) {
        this.location = location;
        this.totalRooms = totalRooms;
        this.availableRooms = availableRooms;
        this.bookedRooms = bookedRooms;
        this.checkInDate = checkInDate;
        this.checkOutDate = checkOutDate;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public int getTotalRooms() {
        return totalRooms;
    }

    public void setTotalRooms(int totalRooms) {
        this.totalRooms = totalRooms;
    }

    public int getAvailableRooms() {
        return availableRooms;
    }

    public void setAvailableRooms(int availableRooms) {
        this.availableRooms = availableRooms;
    }

    public int getBookedRooms() {
        return bookedRooms;
    }

    public void setBookedRooms(int bookedRooms) {
        this.bookedRooms = bookedRooms;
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

    public List<RoomAvailabilityDetailDto> getRooms() {
        return rooms;
    }

    public void setRooms(List<RoomAvailabilityDetailDto> rooms) {
        this.rooms = rooms;
    }
}
