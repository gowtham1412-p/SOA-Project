package com.starlight.room.service.impl;

import com.starlight.room.entity.Room;
import com.starlight.room.exception.BadRequestException;
import com.starlight.room.exception.ConflictException;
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
import org.springframework.web.client.RestOperations;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import com.starlight.room.exception.ServiceUnavailableException;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
public class RoomServiceImpl implements RoomService {

    private static final Logger log = LoggerFactory.getLogger(RoomServiceImpl.class);

    private final RoomRepository roomRepository;
    private final RestOperations restTemplate;

    @Value("${booking.service.url:http://localhost:8082}")
    private String bookingServiceUrl;

    public RoomServiceImpl(RoomRepository roomRepository, RestOperations restTemplate) {
        this.roomRepository = roomRepository;
        this.restTemplate = restTemplate;
    }

    @Override
    public Room createRoom(Room room) {
        if (room.getAvailabilityStatus() == null || room.getAvailabilityStatus().isBlank()) {
            room.setAvailabilityStatus("AVAILABLE");
        }
        if (room.getLocation() == null || room.getLocation().isBlank()) {
            room.setLocation("Starlight Main Property");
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

    @CircuitBreaker(name = "bookingServiceCircuitBreaker", fallbackMethod = "fetchBookedRoomIdsFallback")
    private List<Long> fetchBookedRoomIdsFromBookingService(LocalDate checkIn, LocalDate checkOut) {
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
        return Collections.emptyList();
    }

    public List<Long> fetchBookedRoomIdsFallback(LocalDate checkIn, LocalDate checkOut, Throwable t) {
        log.error("Circuit breaker fallback triggered for booking-service (fetchBookedRoomIds): {}", t.getMessage());
        throw new ServiceUnavailableException("Booking Service is currently unavailable to verify room reservations. Availability cannot be determined.");
    }

    @Override
    public List<Room> searchRooms(
            String roomType,
            Double minPrice,
            Double maxPrice,
            String location,
            LocalDate checkIn,
            LocalDate checkOut) {

        // Validate price constraints
        if (minPrice != null && minPrice < 0) {
            throw new BadRequestException("Minimum price cannot be negative");
        }
        if (maxPrice != null && maxPrice < 0) {
            throw new BadRequestException("Maximum price cannot be negative");
        }
        if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
            throw new BadRequestException("Minimum price (" + minPrice + ") cannot be greater than maximum price (" + maxPrice + ")");
        }

        // Determine base candidate pool based on date availability
        List<Room> candidateRooms;
        if (checkIn != null || checkOut != null) {
            // When dates are provided, require both and enforce check-out > check-in
            candidateRooms = getAvailableRooms(checkIn, checkOut);
        } else {
            // If no dates specified, evaluate across all inventory
            candidateRooms = roomRepository.findAll();
        }

        // Apply room type, price range, and property/location filters
        return candidateRooms.stream()
                .filter(room -> {
                    if (roomType != null && !roomType.isBlank()) {
                        String type = room.getRoomType();
                        if (type == null || !type.toLowerCase().contains(roomType.trim().toLowerCase())) {
                            return false;
                        }
                    }
                    if (minPrice != null) {
                        if (room.getPrice() == null || room.getPrice() < minPrice) {
                            return false;
                        }
                    }
                    if (maxPrice != null) {
                        if (room.getPrice() == null || room.getPrice() > maxPrice) {
                            return false;
                        }
                    }
                    if (location != null && !location.isBlank()) {
                        String loc = room.getLocation();
                        if (loc == null || !loc.toLowerCase().contains(location.trim().toLowerCase())) {
                            return false;
                        }
                    }
                    return true;
                })
                .toList();
    }

    @Override
    public Room updateRoom(Long roomId, Room roomDetails) {
        Room existingRoom = getRoomById(roomId);
        existingRoom.setRoomType(roomDetails.getRoomType());
        existingRoom.setPrice(roomDetails.getPrice());
        if (roomDetails.getLocation() != null && !roomDetails.getLocation().isBlank()) {
            existingRoom.setLocation(roomDetails.getLocation());
        }
        if (roomDetails.getAvailabilityStatus() != null && !roomDetails.getAvailabilityStatus().isBlank()) {
            existingRoom.setAvailabilityStatus(roomDetails.getAvailabilityStatus());
        }
        return roomRepository.save(existingRoom);
    }

    @Override
    public void deleteRoom(Long roomId) {
        Room room = getRoomById(roomId);
        long activeBookings = fetchActiveBookingCountFromBookingService(roomId);
        if (activeBookings > 0) {
            throw new ConflictException(
                    "Cannot delete Room #" + roomId + " (" + room.getRoomType() + ") because it has "
                            + activeBookings + " active confirmed booking(s). Cancel active bookings first or mark the room as MAINTENANCE."
            );
        }
        roomRepository.delete(room);
    }

    @CircuitBreaker(name = "bookingServiceCircuitBreaker", fallbackMethod = "fetchActiveBookingCountFallback")
    private long fetchActiveBookingCountFromBookingService(Long roomId) {
        String url = bookingServiceUrl + "/bookings/room/" + roomId + "/active-count";
        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                url,
                HttpMethod.GET,
                null,
                new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Object countObj = response.getBody().get("activeBookings");
            if (countObj instanceof Number number) {
                return number.longValue();
            }
            if (countObj != null) {
                return Long.parseLong(countObj.toString());
            }
        }
        return 0L;
    }

    public long fetchActiveBookingCountFallback(Long roomId, Throwable t) {
        log.error("Circuit breaker fallback triggered for booking-service (active booking count) on room {}: {}", roomId, t.getMessage());
        throw new ServiceUnavailableException("Booking Service is currently unavailable. Cannot verify active bookings for room " + roomId + ".");
    }
}
