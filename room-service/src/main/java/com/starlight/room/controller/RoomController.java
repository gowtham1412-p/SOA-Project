package com.starlight.room.controller;

import com.starlight.room.entity.Room;
import com.starlight.room.exception.ForbiddenException;
import com.starlight.room.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/rooms", "/api/rooms"})
public class RoomController {

    @Value("${server.port:8081}")
    private String serverPort;

    @Value("${spring.application.name:room-service}")
    private String applicationName;

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    private void ensureAdminIfHeaderPresent(String authRole) {
        if (authRole != null && !"ADMIN".equalsIgnoreCase(authRole.trim())) {
            throw new ForbiddenException("Access denied. Only ADMIN users are authorized to modify room inventory.");
        }
    }

    /**
     * POST /rooms
     * Create a new room
     */
    @PostMapping
    public ResponseEntity<Room> createRoom(
            @Valid @RequestBody Room room,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        ensureAdminIfHeaderPresent(authRole);
        Room createdRoom = roomService.createRoom(room);
        return new ResponseEntity<>(createdRoom, HttpStatus.CREATED);
    }

    /**
     * GET /rooms
     * List all rooms in the system or search with filter query parameters
     */
    @GetMapping
    public ResponseEntity<List<Room>> getAllRooms(
            @RequestParam(value = "roomType", required = false) String roomType,
            @RequestParam(value = "minPrice", required = false) Double minPrice,
            @RequestParam(value = "maxPrice", required = false) Double maxPrice,
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "checkIn", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam(value = "checkOut", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut) {
        if (roomType != null || minPrice != null || maxPrice != null || location != null || checkIn != null || checkOut != null) {
            List<Room> searchResults = roomService.searchRooms(roomType, minPrice, maxPrice, location, checkIn, checkOut);
            return ResponseEntity.ok(searchResults);
        }
        List<Room> rooms = roomService.getAllRooms();
        return ResponseEntity.ok(rooms);
    }

    /**
     * GET /rooms/search?roomType=...&minPrice=...&maxPrice=...&location=...&checkIn=...&checkOut=...
     * Search rooms by roomType, price range, property/location, and check-in/out dates
     */
    @GetMapping("/search")
    public ResponseEntity<List<Room>> searchRooms(
            @RequestParam(value = "roomType", required = false) String roomType,
            @RequestParam(value = "minPrice", required = false) Double minPrice,
            @RequestParam(value = "maxPrice", required = false) Double maxPrice,
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "checkIn", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam(value = "checkOut", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut) {
        List<Room> searchResults = roomService.searchRooms(roomType, minPrice, maxPrice, location, checkIn, checkOut);
        return ResponseEntity.ok(searchResults);
    }

    /**
     * GET /rooms/available?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD
     * Retrieve available rooms, optionally filtered by check-in, check-out, and search attributes
     */
    @GetMapping("/available")
    public ResponseEntity<List<Room>> getAvailableRooms(
            @RequestParam(value = "checkIn", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam(value = "checkOut", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut,
            @RequestParam(value = "roomType", required = false) String roomType,
            @RequestParam(value = "minPrice", required = false) Double minPrice,
            @RequestParam(value = "maxPrice", required = false) Double maxPrice,
            @RequestParam(value = "location", required = false) String location) {
        if (roomType != null || minPrice != null || maxPrice != null || location != null) {
            List<Room> searchResults = roomService.searchRooms(roomType, minPrice, maxPrice, location, checkIn, checkOut);
            return ResponseEntity.ok(searchResults);
        }
        List<Room> availableRooms = roomService.getAvailableRooms(checkIn, checkOut);
        return ResponseEntity.ok(availableRooms);
    }

    /**
     * GET /rooms/{id}
     * Get room details by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Room> getRoomById(@PathVariable("id") Long id) {
        Room room = roomService.getRoomById(id);
        return ResponseEntity.ok(room);
    }

    /**
     * PUT /rooms/{id}
     * Update an existing room
     */
    @PutMapping("/{id}")
    public ResponseEntity<Room> updateRoom(
            @PathVariable("id") Long id,
            @Valid @RequestBody Room room,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        ensureAdminIfHeaderPresent(authRole);
        Room updatedRoom = roomService.updateRoom(id, room);
        return ResponseEntity.ok(updatedRoom);
    }

    /**
     * DELETE /rooms/{id}
     * Delete a room by ID (permitted when no active confirmed bookings exist)
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteRoom(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        ensureAdminIfHeaderPresent(authRole);
        roomService.deleteRoom(id);
        return ResponseEntity.ok(Map.of("message", "Room with ID " + id + " deleted successfully"));
    }

    /**
     * GET /rooms/instance-info
     * Verification endpoint returning active instance ID and port for load balancing verification
     */
    @GetMapping("/instance-info")
    public ResponseEntity<Map<String, Object>> getInstanceInfo() {
        String instanceId = applicationName + ":" + serverPort;
        return ResponseEntity.ok(Map.of(
                "service", applicationName,
                "port", serverPort,
                "instanceId", instanceId,
                "timestamp", java.time.LocalDateTime.now().toString(),
                "message", "Request successfully handled by room-service instance on port " + serverPort
        ));
    }
}
