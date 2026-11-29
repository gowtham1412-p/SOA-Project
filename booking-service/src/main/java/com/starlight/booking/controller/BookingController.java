package com.starlight.booking.controller;

import com.starlight.booking.dto.BookingRequest;
import com.starlight.booking.dto.BookingResponse;
import com.starlight.booking.dto.LocationAvailabilityReportDto;
import com.starlight.booking.dto.LocationBookingsReportDto;
import com.starlight.booking.dto.RoomBookingsReportDto;
import com.starlight.booking.entity.Booking;
import com.starlight.booking.exception.ForbiddenException;
import com.starlight.booking.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/bookings", "/api/bookings"})
public class BookingController {

    @Value("${server.port:8082}")
    private String serverPort;

    @Value("${spring.application.name:booking-service}")
    private String applicationName;

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    private boolean isAdmin(String authRole) {
        return authRole != null && "ADMIN".equalsIgnoreCase(authRole.trim());
    }

    /**
     * POST /bookings
     * Create a new booking with validation and overlap check
     */
    @PostMapping
    public ResponseEntity<Booking> createBooking(
            @Valid @RequestBody BookingRequest request,
            @RequestHeader(value = "X-User-Id", required = false) Long authUserId,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !isAdmin(authRole) && authUserId != null && !authUserId.equals(request.getUserId())) {
            throw new ForbiddenException("Access denied. You cannot create bookings on behalf of another user.");
        }
        Booking createdBooking = bookingService.createBooking(request);
        return new ResponseEntity<>(createdBooking, HttpStatus.CREATED);
    }

    /**
     * GET /bookings
     * List all bookings with customer and room details (ADMIN only)
     */
    @GetMapping
    public ResponseEntity<List<BookingResponse>> getAllBookings(
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !isAdmin(authRole)) {
            throw new ForbiddenException("Access denied. Only ADMIN users are authorized to view all bookings.");
        }
        List<BookingResponse> bookings = bookingService.getAllBookingsWithDetails();
        return ResponseEntity.ok(bookings);
    }

    /**
     * GET /bookings/{id}
     * Get booking details by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBookingById(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) Long authUserId,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        Booking booking = bookingService.getBookingById(id);
        if (authRole != null && !isAdmin(authRole) && (authUserId == null || !authUserId.equals(booking.getUserId()))) {
            throw new ForbiddenException("Access denied. You are only authorized to view your own bookings.");
        }
        return ResponseEntity.ok(booking);
    }

    /**
     * GET /bookings/user/{userId}
     * Get all bookings for a specific user
     */
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Booking>> getBookingsByUserId(
            @PathVariable("userId") Long userId,
            @RequestHeader(value = "X-User-Id", required = false) Long authUserId,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !isAdmin(authRole) && (authUserId == null || !authUserId.equals(userId))) {
            throw new ForbiddenException("Access denied. You are only authorized to view your own bookings.");
        }
        List<Booking> bookings = bookingService.getBookingsByUserId(userId);
        return ResponseEntity.ok(bookings);
    }

    /**
     * DELETE /bookings/{id}
     * Cancel an existing booking (sets status to CANCELLED so room is unblocked)
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> cancelBooking(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) Long authUserId,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        Booking booking = bookingService.getBookingById(id);
        if (authRole != null && !isAdmin(authRole) && (authUserId == null || !authUserId.equals(booking.getUserId()))) {
            throw new ForbiddenException("Access denied. You are only authorized to cancel your own bookings.");
        }
        bookingService.cancelBooking(id);
        return ResponseEntity.ok(Map.of(
                "message", "Booking with ID " + id + " has been cancelled successfully. The room is now available for new bookings.",
                "bookingId", String.valueOf(id),
                "status", "CANCELLED"
        ));
    }

    /**
     * GET /bookings/booked-room-ids?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD
     * Internal endpoint queried by room-service to filter available rooms
     */
    @GetMapping("/booked-room-ids")
    public ResponseEntity<List<Long>> getBookedRoomIds(
            @RequestParam("checkIn") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam("checkOut") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut) {
        List<Long> bookedRoomIds = bookingService.getBookedRoomIdsForDateRange(checkIn, checkOut);
        return ResponseEntity.ok(bookedRoomIds);
    }

    /**
     * GET /bookings/room/{roomId}/active-count
     * Internal endpoint queried by room-service before deleting a room
     */
    @GetMapping("/room/{roomId}/active-count")
    public ResponseEntity<Map<String, Object>> getActiveBookingCountForRoom(@PathVariable("roomId") Long roomId) {
        long activeBookings = bookingService.countActiveBookingsForRoom(roomId);
        return ResponseEntity.ok(Map.of(
                "roomId", roomId,
                "activeBookings", activeBookings
        ));
    }

    /**
     * GET /bookings/reports/date-wise?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
     * Date-wise booking report (ADMIN only)
     */
    @GetMapping("/reports/date-wise")
    public ResponseEntity<List<BookingResponse>> getDateWiseBookings(
            @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(value = "checkInDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkInDate,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !isAdmin(authRole)) {
            throw new ForbiddenException("Access denied. Only ADMIN users are authorized to view date-wise booking reports.");
        }
        LocalDate start = startDate != null ? startDate : checkInDate;
        LocalDate end = endDate != null ? endDate : (startDate == null && checkInDate != null ? checkInDate : null);
        List<BookingResponse> report = bookingService.getDateWiseBookings(start, end);
        return ResponseEntity.ok(report);
    }

    /**
     * GET /bookings/reports/room-wise/{roomId}
     * Room-wise booking report with confirmed and cancelled bookings separated (ADMIN only)
     */
    @GetMapping("/reports/room-wise/{roomId}")
    public ResponseEntity<RoomBookingsReportDto> getRoomWiseBookings(
            @PathVariable("roomId") Long roomId,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !isAdmin(authRole)) {
            throw new ForbiddenException("Access denied. Only ADMIN users are authorized to view room-wise booking reports.");
        }
        RoomBookingsReportDto report = bookingService.getRoomWiseBookings(roomId);
        return ResponseEntity.ok(report);
    }

    /**
     * GET /bookings/reports/location-availability?location=...&checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD
     * Location-wise room availability report for selected dates (ADMIN only)
     */
    @GetMapping("/reports/location-availability")
    public ResponseEntity<List<LocationAvailabilityReportDto>> getLocationAvailabilityReport(
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "checkIn", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam(value = "checkOut", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !isAdmin(authRole)) {
            throw new ForbiddenException("Access denied. Only ADMIN users are authorized to view location availability reports.");
        }
        List<LocationAvailabilityReportDto> report = bookingService.getLocationAvailabilityReport(location, checkIn, checkOut);
        return ResponseEntity.ok(report);
    }

    /**
     * GET /bookings/reports/location-bookings?location=...
     * Location-wise booking information grouped by property/location (ADMIN only)
     */
    @GetMapping("/reports/location-bookings")
    public ResponseEntity<List<LocationBookingsReportDto>> getLocationBookingsReport(
            @RequestParam(value = "location", required = false) String location,
            @RequestHeader(value = "X-User-Role", required = false) String authRole) {
        if (authRole != null && !isAdmin(authRole)) {
            throw new ForbiddenException("Access denied. Only ADMIN users are authorized to view location booking reports.");
        }
        List<LocationBookingsReportDto> report = bookingService.getLocationWiseBookings(location);
        return ResponseEntity.ok(report);
    }

    /**
     * GET /bookings/instance-info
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
                "message", "Request successfully handled by booking-service instance on port " + serverPort
        ));
    }
}
