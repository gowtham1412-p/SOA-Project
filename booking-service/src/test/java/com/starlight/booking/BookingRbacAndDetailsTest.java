package com.starlight.booking;

import com.starlight.booking.client.RoomClient;
import com.starlight.booking.client.UserClient;
import com.starlight.booking.controller.BookingController;
import com.starlight.booking.dto.BookingRequest;
import com.starlight.booking.dto.BookingResponse;
import com.starlight.booking.dto.LocationAvailabilityReportDto;
import com.starlight.booking.dto.LocationBookingsReportDto;
import com.starlight.booking.dto.RoomBookingsReportDto;
import com.starlight.booking.dto.RoomDto;
import com.starlight.booking.dto.UserDto;
import com.starlight.booking.entity.Booking;
import com.starlight.booking.exception.ForbiddenException;
import com.starlight.booking.repository.BookingRepository;
import com.starlight.booking.service.impl.BookingServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class BookingRbacAndDetailsTest {

    private BookingRepository bookingRepository;
    private RoomClient roomClient;
    private UserClient userClient;
    private BookingServiceImpl bookingService;
    private BookingController bookingController;

    @BeforeEach
    void setUp() {
        bookingRepository = mock(BookingRepository.class);
        roomClient = mock(RoomClient.class);
        userClient = mock(UserClient.class);
        bookingService = new BookingServiceImpl(bookingRepository, roomClient, userClient);
        bookingController = new BookingController(bookingService);
    }

    @Test
    void nonAdminCannotViewAllBookingsOrOtherUsersBookings() {
        assertThrows(ForbiddenException.class, () -> bookingController.getAllBookings("USER"));
        assertThrows(ForbiddenException.class, () -> bookingController.getBookingsByUserId(99L, 2L, "USER"));

        BookingRequest request = new BookingRequest();
        request.setUserId(99L);
        request.setRoomId(1L);
        request.setCheckInDate(LocalDate.now().plusDays(1));
        request.setCheckOutDate(LocalDate.now().plusDays(3));
        assertThrows(ForbiddenException.class, () -> bookingController.createBooking(request, 2L, "USER"));

        Booking booking = new Booking(50L, 99L, 1L, LocalDate.now().plusDays(1), LocalDate.now().plusDays(2), "CONFIRMED");
        when(bookingRepository.findById(50L)).thenReturn(Optional.of(booking));
        assertThrows(ForbiddenException.class, () -> bookingController.getBookingById(50L, 2L, "USER"));
        assertThrows(ForbiddenException.class, () -> bookingController.cancelBooking(50L, 2L, "USER"));
    }

    @Test
    void adminGetsEnrichedBookingsWithCustomerAndRoomDetails() {
        Booking booking = new Booking(10L, 2L, 1L, LocalDate.now().plusDays(2), LocalDate.now().plusDays(5), "CONFIRMED");
        when(bookingRepository.findAll()).thenReturn(List.of(booking));
        when(userClient.getAllUsers()).thenReturn(List.of(new UserDto(2L, "Demo Guest", "guest@starlight.com", "USER")));
        when(roomClient.getAllRooms()).thenReturn(List.of(new RoomDto(1L, "Presidential Ocean Suite", 550.0, "AVAILABLE")));

        List<BookingResponse> result = bookingController.getAllBookings("ADMIN").getBody();
        assertEquals(1, result.size());
        BookingResponse item = result.get(0);
        assertEquals("CONFIRMED", item.getStatus());
        assertEquals("Demo Guest", item.getCustomerName());
        assertEquals("guest@starlight.com", item.getCustomerEmail());
        assertEquals("Presidential Ocean Suite", item.getRoomType());
        assertEquals(550.0, item.getRoomPrice());
    }

    @Test
    void nonAdminCannotAccessReportingEndpoints() {
        assertThrows(ForbiddenException.class, () -> bookingController.getDateWiseBookings(null, null, null, "USER"));
        assertThrows(ForbiddenException.class, () -> bookingController.getRoomWiseBookings(1L, "USER"));
        assertThrows(ForbiddenException.class, () -> bookingController.getLocationAvailabilityReport(null, null, null, "USER"));
        assertThrows(ForbiddenException.class, () -> bookingController.getLocationBookingsReport(null, "USER"));
    }

    @Test
    void dateWiseBookingsReturnsFilteredBookings() {
        LocalDate checkIn = LocalDate.now().plusDays(3);
        LocalDate checkOut = LocalDate.now().plusDays(6);
        Booking booking = new Booking(101L, 5L, 2L, checkIn, checkOut, "CONFIRMED");
        when(bookingRepository.findByCheckInDateRange(checkIn, checkIn)).thenReturn(List.of(booking));
        when(userClient.getAllUsers()).thenReturn(List.of(new UserDto(5L, "Alice Wonderland", "alice@test.com", "USER")));
        when(roomClient.getAllRooms()).thenReturn(List.of(new RoomDto(2L, "Deluxe Sunset Room", 280.0, "Sunset Beach Resort", "AVAILABLE")));

        List<BookingResponse> report = bookingController.getDateWiseBookings(null, null, checkIn, "ADMIN").getBody();
        assertEquals(1, report.size());
        assertEquals(101L, report.get(0).getBookingId());
        assertEquals("Alice Wonderland", report.get(0).getCustomerName());
        assertEquals("Sunset Beach Resort", report.get(0).getLocation());
    }

    @Test
    void roomWiseBookingsReportSeparatesConfirmedAndCancelled() {
        LocalDate in1 = LocalDate.now().plusDays(2);
        LocalDate out1 = LocalDate.now().plusDays(4);
        LocalDate in2 = LocalDate.now().plusDays(10);
        LocalDate out2 = LocalDate.now().plusDays(12);

        Booking b1 = new Booking(11L, 2L, 1L, in1, out1, "CONFIRMED");
        Booking b2 = new Booking(12L, 3L, 1L, in2, out2, "CANCELLED");

        when(roomClient.getRoomById(1L)).thenReturn(new RoomDto(1L, "Presidential Suite", 500.0, "Oceanfront Wing", "AVAILABLE"));
        when(bookingRepository.findByRoomIdOrderByCheckInDateDesc(1L)).thenReturn(List.of(b1, b2));
        when(userClient.getAllUsers()).thenReturn(List.of(
                new UserDto(2L, "Bob", "bob@test.com", "USER"),
                new UserDto(3L, "Carol", "carol@test.com", "USER")
        ));
        when(roomClient.getAllRooms()).thenReturn(List.of(new RoomDto(1L, "Presidential Suite", 500.0, "Oceanfront Wing", "AVAILABLE")));

        RoomBookingsReportDto report = bookingController.getRoomWiseBookings(1L, "ADMIN").getBody();
        assertEquals(1L, report.getRoomId());
        assertEquals(2, report.getTotalBookings());
        assertEquals(1, report.getConfirmedCount());
        assertEquals(1, report.getCancelledCount());
        assertEquals(1, report.getConfirmedBookings().size());
        assertEquals("CONFIRMED", report.getConfirmedBookings().get(0).getStatus());
        assertEquals(1, report.getCancelledBookings().size());
        assertEquals("CANCELLED", report.getCancelledBookings().get(0).getStatus());
    }

    @Test
    void locationAvailabilityReportCalculatesTotalsAndAvailableRooms() {
        LocalDate checkIn = LocalDate.now().plusDays(2);
        LocalDate checkOut = LocalDate.now().plusDays(4);

        RoomDto r1 = new RoomDto(1L, "Suite 1", 300.0, "Oceanfront Wing", "AVAILABLE");
        RoomDto r2 = new RoomDto(2L, "Suite 2", 350.0, "Oceanfront Wing", "AVAILABLE");
        RoomDto r3 = new RoomDto(3L, "Villa 1", 500.0, "Sunset Beach Resort", "AVAILABLE");

        when(bookingRepository.findBookedRoomIdsForDateRange(checkIn, checkOut)).thenReturn(List.of(1L));
        when(roomClient.getAllRooms()).thenReturn(List.of(r1, r2, r3));

        List<LocationAvailabilityReportDto> report = bookingController.getLocationAvailabilityReport("Oceanfront", checkIn, checkOut, "ADMIN").getBody();
        assertEquals(1, report.size());
        LocationAvailabilityReportDto oceanfront = report.get(0);
        assertEquals("Oceanfront Wing", oceanfront.getLocation());
        assertEquals(2, oceanfront.getTotalRooms());
        assertEquals(1, oceanfront.getBookedRooms());
        assertEquals(1, oceanfront.getAvailableRooms());
        assertEquals(2, oceanfront.getRooms().size());
        assertFalse(oceanfront.getRooms().get(0).isAvailable());
        assertTrue(oceanfront.getRooms().get(1).isAvailable());
    }

    @Test
    void locationBookingsReportGroupsByProperty() {
        Booking b1 = new Booking(1L, 2L, 101L, LocalDate.now().plusDays(1), LocalDate.now().plusDays(3), "CONFIRMED");
        Booking b2 = new Booking(2L, 3L, 201L, LocalDate.now().plusDays(4), LocalDate.now().plusDays(7), "CANCELLED");

        when(bookingRepository.findAll()).thenReturn(List.of(b1, b2));
        when(userClient.getAllUsers()).thenReturn(List.of(
                new UserDto(2L, "Guest 1", "g1@test.com", "USER"),
                new UserDto(3L, "Guest 2", "g2@test.com", "USER")
        ));
        when(roomClient.getAllRooms()).thenReturn(List.of(
                new RoomDto(101L, "Ocean Villa", 400.0, "Lagoon Bay", "AVAILABLE"),
                new RoomDto(201L, "Sunset Suite", 300.0, "Sunset Beach Resort", "AVAILABLE")
        ));

        List<LocationBookingsReportDto> report = bookingController.getLocationBookingsReport(null, "ADMIN").getBody();
        assertEquals(2, report.size());
        LocationBookingsReportDto lagoon = report.stream().filter(r -> "Lagoon Bay".equals(r.getLocation())).findFirst().orElseThrow();
        assertEquals(1, lagoon.getTotalBookings());
        assertEquals(1, lagoon.getConfirmedCount());
        assertEquals(0, lagoon.getCancelledCount());
    }
}
