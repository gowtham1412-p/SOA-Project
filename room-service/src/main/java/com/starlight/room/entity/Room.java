package com.starlight.room.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@Entity
@Table(name = "rooms")
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "room_id")
    private Long roomId;

    @NotBlank(message = "Room type is required")
    @Column(name = "room_type", nullable = false)
    private String roomType;

    @NotNull(message = "Price is required")
    @Positive(message = "Price must be greater than 0")
    @Column(name = "price", nullable = false)
    private Double price;

    @Column(name = "availability_status", nullable = false)
    private String availabilityStatus = "AVAILABLE";

    @Column(name = "location")
    private String location = "Starlight Main Property";

    public Room() {
    }

    public Room(Long roomId, String roomType, Double price, String availabilityStatus) {
        this.roomId = roomId;
        this.roomType = roomType;
        this.price = price;
        this.availabilityStatus = (availabilityStatus != null && !availabilityStatus.isBlank())
                ? availabilityStatus : "AVAILABLE";
        this.location = "Starlight Main Property";
    }

    public Room(String roomType, Double price, String availabilityStatus) {
        this.roomType = roomType;
        this.price = price;
        this.availabilityStatus = (availabilityStatus != null && !availabilityStatus.isBlank())
                ? availabilityStatus : "AVAILABLE";
        this.location = "Starlight Main Property";
    }

    public Room(Long roomId, String roomType, Double price, String location, String availabilityStatus) {
        this.roomId = roomId;
        this.roomType = roomType;
        this.price = price;
        this.location = (location != null && !location.isBlank()) ? location : "Starlight Main Property";
        this.availabilityStatus = (availabilityStatus != null && !availabilityStatus.isBlank())
                ? availabilityStatus : "AVAILABLE";
    }

    public Room(String roomType, Double price, String location, String availabilityStatus) {
        this.roomType = roomType;
        this.price = price;
        this.location = (location != null && !location.isBlank()) ? location : "Starlight Main Property";
        this.availabilityStatus = (availabilityStatus != null && !availabilityStatus.isBlank())
                ? availabilityStatus : "AVAILABLE";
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
        this.availabilityStatus = (availabilityStatus != null && !availabilityStatus.isBlank())
                ? availabilityStatus : "AVAILABLE";
    }

    public String getLocation() {
        return location != null && !location.isBlank() ? location : "Starlight Main Property";
    }

    public void setLocation(String location) {
        this.location = (location != null && !location.isBlank()) ? location : "Starlight Main Property";
    }

    @Override
    public String toString() {
        return "Room{" +
                "roomId=" + roomId +
                ", roomType='" + roomType + '\'' +
                ", price=" + price +
                ", location='" + location + '\'' +
                ", availabilityStatus='" + availabilityStatus + '\'' +
                '}';
    }
}
