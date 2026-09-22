package com.starlight.booking.controller;

import com.starlight.booking.dto.BookingRequest;
import com.starlight.booking.entity.Booking;
import com.starlight.booking.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/bookings", "/api/bookings"})
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    /**
     * POST /bookings
     * Create a new booking with validation and overlap check
     */
    @PostMapping
    public ResponseEntity<Booking> createBooking(@Valid @RequestBody BookingRequest request) {
        Booking createdBooking = bookingService.createBooking(request);
        return new ResponseEntity<>(createdBooking, HttpStatus.CREATED);
    }

    /**
     * GET /bookings
     * List all bookings
     */
    @GetMapping
    public ResponseEntity<List<Booking>> getAllBookings() {
        List<Booking> bookings = bookingService.getAllBookings();
        return ResponseEntity.ok(bookings);
    }

    /**
     * GET /bookings/{id}
     * Get booking details by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBookingById(@PathVariable("id") Long id) {
        Booking booking = bookingService.getBookingById(id);
        return ResponseEntity.ok(booking);
    }

    /**
     * GET /bookings/user/{userId}
     * Get all bookings for a specific user
     */
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Booking>> getBookingsByUserId(@PathVariable("userId") Long userId) {
        List<Booking> bookings = bookingService.getBookingsByUserId(userId);
        return ResponseEntity.ok(bookings);
    }

    /**
     * DELETE /bookings/{id}
     * Cancel an existing booking (sets status to CANCELLED so room is unblocked)
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> cancelBooking(@PathVariable("id") Long id) {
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
}
