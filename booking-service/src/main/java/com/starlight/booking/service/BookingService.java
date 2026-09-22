package com.starlight.booking.service;

import com.starlight.booking.dto.BookingRequest;
import com.starlight.booking.entity.Booking;

import java.time.LocalDate;
import java.util.List;

public interface BookingService {

    Booking createBooking(BookingRequest request);

    Booking getBookingById(Long bookingId);

    List<Booking> getBookingsByUserId(Long userId);

    List<Booking> getAllBookings();

    void cancelBooking(Long bookingId);

    List<Long> getBookedRoomIdsForDateRange(LocalDate checkInDate, LocalDate checkOutDate);
}
