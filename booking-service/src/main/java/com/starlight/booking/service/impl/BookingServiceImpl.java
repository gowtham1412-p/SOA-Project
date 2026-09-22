package com.starlight.booking.service.impl;

import com.starlight.booking.client.RoomClient;
import com.starlight.booking.dto.BookingRequest;
import com.starlight.booking.dto.RoomDto;
import com.starlight.booking.entity.Booking;
import com.starlight.booking.exception.BadRequestException;
import com.starlight.booking.exception.BookingConflictException;
import com.starlight.booking.exception.ResourceNotFoundException;
import com.starlight.booking.repository.BookingRepository;
import com.starlight.booking.service.BookingService;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class BookingServiceImpl implements BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingServiceImpl.class);

    private final BookingRepository bookingRepository;
    private final RoomClient roomClient;

    public BookingServiceImpl(BookingRepository bookingRepository, RoomClient roomClient) {
        this.bookingRepository = bookingRepository;
        this.roomClient = roomClient;
    }

    @Override
    public Booking createBooking(BookingRequest request) {
        Long roomId = request.getRoomId();
        LocalDate checkIn = request.getCheckInDate();
        LocalDate checkOut = request.getCheckOutDate();

        // 1. Check whether check-in / check-out dates are valid
        if (checkIn == null || checkOut == null) {
            throw new BadRequestException("Check-in and check-out dates are required");
        }
        if (checkIn.isBefore(LocalDate.now())) {
            throw new BadRequestException("Check-in date cannot be in the past (must be today or later)");
        }
        if (!checkOut.isAfter(checkIn)) {
            throw new BadRequestException("Check-out date (" + checkOut + ") must be strictly after check-in date (" + checkIn + ")");
        }

        // 2. Check whether room exists and get room info using OpenFeign (Eureka: ROOM-SERVICE)
        RoomDto room = verifyAndFetchRoomInfo(roomId);

        // Verify room inventory status
        if (room != null && room.getAvailabilityStatus() != null &&
                !"AVAILABLE".equalsIgnoreCase(room.getAvailabilityStatus())) {
            throw new BadRequestException("Room " + roomId + " is currently marked as '" +
                    room.getAvailabilityStatus() + "' in inventory and cannot be booked");
        }

        // 3. Prevent double booking for overlapping date ranges
        // Overlap condition: existing.checkInDate < newCheckOutDate AND existing.checkOutDate > newCheckInDate
        // Only CONFIRMED bookings block the room (CANCELLED bookings do NOT block)
        List<Booking> overlapping = bookingRepository.findOverlappingBookings(roomId, checkIn, checkOut);
        if (!overlapping.isEmpty()) {
            Booking conflict = overlapping.get(0);
            throw new BookingConflictException("Room " + roomId + " is already booked for the selected dates. " +
                    "Existing confirmed booking: " + conflict.getCheckInDate() + " to " + conflict.getCheckOutDate() + ".");
        }

        // 4. Create and persist confirmed booking
        Booking booking = new Booking();
        booking.setUserId(request.getUserId());
        booking.setRoomId(roomId);
        booking.setCheckInDate(checkIn);
        booking.setCheckOutDate(checkOut);
        booking.setStatus("CONFIRMED");

        return bookingRepository.save(booking);
    }

    private RoomDto verifyAndFetchRoomInfo(Long roomId) {
        try {
            RoomDto room = roomClient.getRoomById(roomId);
            if (room == null) {
                throw new ResourceNotFoundException("Room not found with ID: " + roomId);
            }
            log.info("Successfully fetched room details via OpenFeign from ROOM-SERVICE: {}", room);
            return room;
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Room not found with ID: " + roomId);
        } catch (FeignException.Unauthorized e) {
            throw new BadRequestException("Unauthorized call to Room Service: " + e.getMessage());
        } catch (FeignException.Forbidden e) {
            throw new BadRequestException("Forbidden call to Room Service: " + e.getMessage());
        } catch (FeignException e) {
            log.warn("Feign call to ROOM-SERVICE encountered an error: {}. Proceeding with booking validation.", e.getMessage());
            return null;
        } catch (Exception e) {
            log.warn("Could not connect to ROOM-SERVICE via OpenFeign/Eureka: {}. Proceeding in standalone mode.", e.getMessage());
            return null;
        }
    }

    @Override
    public Booking getBookingById(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with ID: " + bookingId));
    }

    @Override
    public List<Booking> getBookingsByUserId(Long userId) {
        return bookingRepository.findByUserId(userId);
    }

    @Override
    public List<Booking> getAllBookings() {
        return bookingRepository.findAll();
    }

    @Override
    public void cancelBooking(Long bookingId) {
        Booking booking = getBookingById(bookingId);
        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new BadRequestException("Booking with ID " + bookingId + " is already cancelled");
        }
        // A cancelled booking must no longer block the room!
        booking.setStatus("CANCELLED");
        bookingRepository.save(booking);
    }

    @Override
    public List<Long> getBookedRoomIdsForDateRange(LocalDate checkInDate, LocalDate checkOutDate) {
        return bookingRepository.findBookedRoomIdsForDateRange(checkInDate, checkOutDate);
    }
}
