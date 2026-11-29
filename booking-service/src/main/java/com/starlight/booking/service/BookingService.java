package com.starlight.booking.service;

import com.starlight.booking.dto.BookingRequest;
import com.starlight.booking.dto.BookingResponse;
import com.starlight.booking.dto.LocationAvailabilityReportDto;
import com.starlight.booking.dto.LocationBookingsReportDto;
import com.starlight.booking.dto.RoomBookingsReportDto;
import com.starlight.booking.entity.Booking;

import java.time.LocalDate;
import java.util.List;

public interface BookingService {

    Booking createBooking(BookingRequest request);

    Booking getBookingById(Long bookingId);

    List<Booking> getBookingsByUserId(Long userId);

    List<Booking> getAllBookings();

    List<BookingResponse> getAllBookingsWithDetails();

    void cancelBooking(Long bookingId);

    List<Long> getBookedRoomIdsForDateRange(LocalDate checkInDate, LocalDate checkOutDate);

    long countActiveBookingsForRoom(Long roomId);

    List<BookingResponse> getDateWiseBookings(LocalDate startDate, LocalDate endDate);

    RoomBookingsReportDto getRoomWiseBookings(Long roomId);

    List<LocationAvailabilityReportDto> getLocationAvailabilityReport(String locationFilter, LocalDate checkIn, LocalDate checkOut);

    List<LocationBookingsReportDto> getLocationWiseBookings(String locationFilter);
}
