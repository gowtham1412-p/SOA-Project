package com.starlight.booking.dto;

public class RoomDto {

    private Long roomId;
    private String roomType;
    private Double price;
    private String location;
    private String availabilityStatus;

    public RoomDto() {
    }

    public RoomDto(Long roomId, String roomType, Double price, String availabilityStatus) {
        this.roomId = roomId;
        this.roomType = roomType;
        this.price = price;
        this.availabilityStatus = availabilityStatus;
    }

    public RoomDto(Long roomId, String roomType, Double price, String location, String availabilityStatus) {
        this.roomId = roomId;
        this.roomType = roomType;
        this.price = price;
        this.location = location;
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

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    @Override
    public String toString() {
        return "RoomDto{" +
                "roomId=" + roomId +
                ", roomType='" + roomType + '\'' +
                ", price=" + price +
                ", location='" + location + '\'' +
                ", availabilityStatus='" + availabilityStatus + '\'' +
                '}';
    }
}
