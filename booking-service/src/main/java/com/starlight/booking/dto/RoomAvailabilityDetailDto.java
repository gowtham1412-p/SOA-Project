package com.starlight.booking.dto;

public class RoomAvailabilityDetailDto {

    private Long roomId;
    private String roomType;
    private Double price;
    private String status; // "AVAILABLE" or "BOOKED"
    private boolean available;

    public RoomAvailabilityDetailDto() {
    }

    public RoomAvailabilityDetailDto(Long roomId, String roomType, Double price, String status, boolean available) {
        this.roomId = roomId;
        this.roomType = roomType;
        this.price = price;
        this.status = status;
        this.available = available;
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

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }
}
