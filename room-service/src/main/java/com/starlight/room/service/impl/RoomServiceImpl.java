package com.starlight.room.service.impl;

import com.starlight.room.entity.Room;
import com.starlight.room.exception.BadRequestException;
import com.starlight.room.exception.ResourceNotFoundException;
import com.starlight.room.repository.RoomRepository;
import com.starlight.room.service.RoomService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

@Service
public class RoomServiceImpl implements RoomService {

    private static final Logger log = LoggerFactory.getLogger(RoomServiceImpl.class);

    private final RoomRepository roomRepository;
    private final RestTemplate restTemplate;

    @Value("${booking.service.url:http://localhost:8082}")
    private String bookingServiceUrl;

    public RoomServiceImpl(RoomRepository roomRepository, RestTemplate restTemplate) {
        this.roomRepository = roomRepository;
        this.restTemplate = restTemplate;
    }

    @Override
    public Room createRoom(Room room) {
        if (room.getAvailabilityStatus() == null || room.getAvailabilityStatus().isBlank()) {
            room.setAvailabilityStatus("AVAILABLE");
        }
        return roomRepository.save(room);
    }

    @Override
    public Room getRoomById(Long roomId) {
        return roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with ID: " + roomId));
    }

    @Override
    public List<Room> getAllRooms() {
        return roomRepository.findAll();
    }

    @Override
    public List<Room> getAvailableRooms(LocalDate checkIn, LocalDate checkOut) {
        // Fetch all rooms currently marked as AVAILABLE in inventory
        List<Room> allAvailableRooms = roomRepository.findByAvailabilityStatusIgnoreCase("AVAILABLE");

        // If no date range is provided, return all AVAILABLE rooms
        if (checkIn == null && checkOut == null) {
            return allAvailableRooms;
        }

        // If one date is provided without the other
        if (checkIn == null || checkOut == null) {
            throw new BadRequestException("Both checkIn and checkOut dates must be provided (format: YYYY-MM-DD)");
        }

        // Date validations
        if (checkIn.isBefore(LocalDate.now())) {
            throw new BadRequestException("Check-in date cannot be in the past");
        }
        if (!checkOut.isAfter(checkIn)) {
            throw new BadRequestException("Check-out date must be strictly after check-in date");
        }

        // Query booking-service for booked room IDs during this date window
        List<Long> bookedRoomIds = fetchBookedRoomIdsFromBookingService(checkIn, checkOut);

        // Filter out any room that has a confirmed booking in that date window
        return allAvailableRooms.stream()
                .filter(room -> !bookedRoomIds.contains(room.getRoomId()))
                .toList();
    }

    private List<Long> fetchBookedRoomIdsFromBookingService(LocalDate checkIn, LocalDate checkOut) {
        try {
            String url = bookingServiceUrl + "/bookings/booked-room-ids?checkIn=" + checkIn + "&checkOut=" + checkOut;
            ResponseEntity<List<Long>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    null,
                    new ParameterizedTypeReference<List<Long>>() {}
            );
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            }
        } catch (Exception e) {
            log.warn("Could not reach booking-service at {}. Returning inventory available rooms without active booking filter. Error: {}",
                    bookingServiceUrl, e.getMessage());
        }
        return Collections.emptyList();
    }

    @Override
    public Room updateRoom(Long roomId, Room roomDetails) {
        Room existingRoom = getRoomById(roomId);
        existingRoom.setRoomType(roomDetails.getRoomType());
        existingRoom.setPrice(roomDetails.getPrice());
        if (roomDetails.getAvailabilityStatus() != null && !roomDetails.getAvailabilityStatus().isBlank()) {
            existingRoom.setAvailabilityStatus(roomDetails.getAvailabilityStatus());
        }
        return roomRepository.save(existingRoom);
    }

    @Override
    public void deleteRoom(Long roomId) {
        Room room = getRoomById(roomId);
        roomRepository.delete(room);
    }
}
