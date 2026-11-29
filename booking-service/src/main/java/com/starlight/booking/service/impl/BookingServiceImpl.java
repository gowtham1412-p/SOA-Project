package com.starlight.booking.service.impl;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.starlight.booking.client.RoomClient;
import com.starlight.booking.client.UserClient;
import com.starlight.booking.dto.BookingRequest;
import com.starlight.booking.dto.BookingResponse;
import com.starlight.booking.dto.LocationAvailabilityReportDto;
import com.starlight.booking.dto.LocationBookingsReportDto;
import com.starlight.booking.dto.RoomAvailabilityDetailDto;
import com.starlight.booking.dto.RoomBookingsReportDto;
import com.starlight.booking.dto.RoomDto;
import com.starlight.booking.dto.UserDto;
import com.starlight.booking.entity.Booking;
import com.starlight.booking.exception.BadRequestException;
import com.starlight.booking.exception.BookingConflictException;
import com.starlight.booking.exception.ForbiddenException;
import com.starlight.booking.exception.ResourceNotFoundException;
import com.starlight.booking.repository.BookingRepository;
import com.starlight.booking.service.BookingService;

import com.starlight.booking.exception.ServiceUnavailableException;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.transaction.annotation.Transactional;
import feign.FeignException;

@Service
public class BookingServiceImpl implements BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingServiceImpl.class);

    private final BookingRepository bookingRepository;
    private final RoomClient roomClient;
    private final UserClient userClient;

    public BookingServiceImpl(BookingRepository bookingRepository, RoomClient roomClient, UserClient userClient) {
        this.bookingRepository = bookingRepository;
        this.roomClient = roomClient;
        this.userClient = userClient;
    }

    @Override
    @Transactional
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

        // Acquire transactional lock for this room to prevent concurrent overbooking across instances
        bookingRepository.acquireRoomBookingLock(roomId);

        // 2. Check whether room exists and get room info using OpenFeign (Eureka: ROOM-SERVICE)
        RoomDto room = verifyAndFetchRoomInfo(roomId);

        // Verify room inventory status
        if (room != null && room.getAvailabilityStatus() != null
                && !"AVAILABLE".equalsIgnoreCase(room.getAvailabilityStatus())) {
            throw new BadRequestException("Room " + roomId + " is currently marked as '"
                    + room.getAvailabilityStatus() + "' in inventory and cannot be booked");
        }

        // 3. Prevent double booking for overlapping date ranges
        // Overlap condition: existing.checkInDate < newCheckOutDate AND existing.checkOutDate > newCheckInDate
        // Only CONFIRMED bookings block the room (CANCELLED bookings do NOT block)
        List<Booking> overlapping = bookingRepository.findOverlappingBookings(roomId, checkIn, checkOut);
        if (!overlapping.isEmpty()) {
            Booking conflict = overlapping.get(0);
            throw new BookingConflictException("Room " + roomId + " is already booked for the selected dates. "
                    + "Existing confirmed booking: " + conflict.getCheckInDate() + " to " + conflict.getCheckOutDate() + ".");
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

    @CircuitBreaker(name = "roomServiceCircuitBreaker", fallbackMethod = "verifyRoomFallback")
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
        }
    }

    public RoomDto verifyRoomFallback(Long roomId, Throwable t) {
        if (t instanceof ResourceNotFoundException || t instanceof BadRequestException || t instanceof ForbiddenException) {
            throw (RuntimeException) t;
        }
        if (t instanceof FeignException feignEx && feignEx.status() == 404) {
            throw new ResourceNotFoundException("Room not found with ID: " + roomId);
        }
        log.error("Circuit breaker fallback triggered for ROOM-SERVICE (verifyAndFetchRoomInfo) on room {}: {}", roomId, t.getMessage());
        throw new ServiceUnavailableException("Room Service is currently unavailable. Cannot verify room inventory for booking.");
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
    public List<BookingResponse> getAllBookingsWithDetails() {
        List<Booking> bookings = bookingRepository.findAll();
        Map<Long, UserDto> usersMap = fetchUsersMap();
        Map<Long, RoomDto> roomsMap = fetchRoomsMap();

        return bookings.stream()
                .sorted(Comparator.comparing(Booking::getBookingId, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(booking -> mapToBookingResponse(booking, usersMap, roomsMap))
                .toList();
    }

    @Override
    public List<BookingResponse> getDateWiseBookings(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && endDate.isBefore(startDate)) {
            throw new BadRequestException("End date (" + endDate + ") must not be before start date (" + startDate + ")");
        }
        List<Booking> bookings = bookingRepository.findByCheckInDateRange(startDate, endDate);
        Map<Long, UserDto> usersMap = fetchUsersMap();
        Map<Long, RoomDto> roomsMap = fetchRoomsMap();

        return bookings.stream()
                .map(booking -> mapToBookingResponse(booking, usersMap, roomsMap))
                .toList();
    }

    @Override
    public RoomBookingsReportDto getRoomWiseBookings(Long roomId) {
        RoomDto room = verifyAndFetchRoomInfo(roomId);
        List<Booking> bookings = bookingRepository.findByRoomIdOrderByCheckInDateDesc(roomId);
        Map<Long, UserDto> usersMap = fetchUsersMap();
        Map<Long, RoomDto> roomsMap = fetchRoomsMap();

        RoomBookingsReportDto report = new RoomBookingsReportDto(
                roomId,
                room != null ? room.getRoomType() : ("Room #" + roomId),
                room != null && room.getLocation() != null ? room.getLocation() : "Starlight Main Property",
                room != null ? room.getPrice() : 0.0,
                room != null && room.getAvailabilityStatus() != null ? room.getAvailabilityStatus() : "AVAILABLE"
        );

        List<BookingResponse> confirmed = new ArrayList<>();
        List<BookingResponse> cancelled = new ArrayList<>();

        for (Booking booking : bookings) {
            BookingResponse resp = mapToBookingResponse(booking, usersMap, roomsMap);
            if ("CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
                confirmed.add(resp);
            } else {
                cancelled.add(resp);
            }
        }

        report.setConfirmedBookings(confirmed);
        report.setCancelledBookings(cancelled);
        report.setTotalBookings(bookings.size());
        report.setConfirmedCount(confirmed.size());
        report.setCancelledCount(cancelled.size());

        return report;
    }

    @Override
    public List<LocationAvailabilityReportDto> getLocationAvailabilityReport(String locationFilter, LocalDate checkIn, LocalDate checkOut) {
        if (checkIn != null && checkOut != null && !checkOut.isAfter(checkIn)) {
            throw new BadRequestException("Check-out date (" + checkOut + ") must be strictly after check-in date (" + checkIn + ")");
        }
        if (checkIn == null && checkOut != null) {
            checkIn = checkOut.minusDays(1);
        } else if (checkIn != null && checkOut == null) {
            checkOut = checkIn.plusDays(1);
        } else if (checkIn == null && checkOut == null) {
            checkIn = LocalDate.now();
            checkOut = checkIn.plusDays(1);
        }

        List<Long> bookedRoomIds = bookingRepository.findBookedRoomIdsForDateRange(checkIn, checkOut);
        List<RoomDto> allRooms = fetchRoomsForReport();

        final LocalDate finalCheckIn = checkIn;
        final LocalDate finalCheckOut = checkOut;

        // Group rooms by location
        Map<String, List<RoomDto>> grouped = allRooms.stream()
                .filter(r -> {
                    if (locationFilter == null || locationFilter.isBlank()) {
                        return true;
                    }
                    String loc = r.getLocation();
                    return loc != null && loc.toLowerCase().contains(locationFilter.trim().toLowerCase());
                })
                .collect(Collectors.groupingBy(r -> r.getLocation() != null && !r.getLocation().isBlank() ? r.getLocation() : "Starlight Main Property"));

        return grouped.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> {
                    String locName = entry.getKey();
                    List<RoomDto> roomsInLocation = entry.getValue();
                    int total = roomsInLocation.size();

                    List<RoomAvailabilityDetailDto> roomDetails = roomsInLocation.stream()
                            .map(r -> {
                                boolean isBookedForDates = bookedRoomIds.contains(r.getRoomId())
                                        || (r.getAvailabilityStatus() != null && !"AVAILABLE".equalsIgnoreCase(r.getAvailabilityStatus()));
                                return new RoomAvailabilityDetailDto(
                                        r.getRoomId(),
                                        r.getRoomType(),
                                        r.getPrice(),
                                        isBookedForDates ? "BOOKED" : "AVAILABLE",
                                        !isBookedForDates
                                );
                            })
                            .sorted(Comparator.comparing(RoomAvailabilityDetailDto::getRoomId))
                            .toList();

                    int booked = (int) roomDetails.stream().filter(d -> !d.isAvailable()).count();
                    int available = total - booked;

                    LocationAvailabilityReportDto locDto = new LocationAvailabilityReportDto(
                            locName, total, available, booked, finalCheckIn, finalCheckOut
                    );
                    locDto.setRooms(roomDetails);
                    return locDto;
                })
                .toList();
    }

    @Override
    public List<LocationBookingsReportDto> getLocationWiseBookings(String locationFilter) {
        List<Booking> bookings = bookingRepository.findAll();
        Map<Long, UserDto> usersMap = fetchUsersMap();
        Map<Long, RoomDto> roomsMap = fetchRoomsMap();

        List<BookingResponse> enriched = bookings.stream()
                .map(b -> mapToBookingResponse(b, usersMap, roomsMap))
                .filter(b -> {
                    if (locationFilter == null || locationFilter.isBlank()) {
                        return true;
                    }
                    String loc = b.getLocation();
                    return loc != null && loc.toLowerCase().contains(locationFilter.trim().toLowerCase());
                })
                .toList();

        Map<String, List<BookingResponse>> grouped = enriched.stream()
                .collect(Collectors.groupingBy(b -> (b.getLocation() != null && !b.getLocation().isBlank()) ? b.getLocation() : "Starlight Main Property"));

        return grouped.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> {
                    String locName = entry.getKey();
                    List<BookingResponse> locBookings = entry.getValue().stream()
                            .sorted(Comparator.comparing(BookingResponse::getCheckInDate, Comparator.nullsLast(Comparator.reverseOrder())))
                            .toList();
                    long total = locBookings.size();
                    long confirmed = locBookings.stream().filter(b -> "CONFIRMED".equalsIgnoreCase(b.getStatus())).count();
                    long cancelled = total - confirmed;

                    LocationBookingsReportDto dto = new LocationBookingsReportDto(locName, total, confirmed, cancelled);
                    dto.setBookings(locBookings);
                    return dto;
                })
                .toList();
    }

    private BookingResponse mapToBookingResponse(Booking booking, Map<Long, UserDto> usersMap, Map<Long, RoomDto> roomsMap) {
        UserDto user = usersMap.get(booking.getUserId());
        RoomDto room = roomsMap.get(booking.getRoomId());
        return new BookingResponse(
                booking.getBookingId(),
                booking.getUserId(),
                booking.getRoomId(),
                booking.getCheckInDate(),
                booking.getCheckOutDate(),
                booking.getStatus(),
                user != null ? user.getName() : null,
                user != null ? user.getEmail() : null,
                room != null ? room.getRoomType() : null,
                room != null ? room.getPrice() : null,
                room != null && room.getLocation() != null ? room.getLocation() : "Starlight Main Property"
        );
    }

    @CircuitBreaker(name = "roomServiceCircuitBreaker", fallbackMethod = "fetchRoomsForReportFallback")
    private List<RoomDto> fetchRoomsForReport() {
        List<RoomDto> rooms = roomClient.getAllRooms();
        if (rooms == null) {
            return Collections.emptyList();
        }
        return rooms;
    }

    public List<RoomDto> fetchRoomsForReportFallback(Throwable t) {
        log.error("Circuit breaker fallback triggered for ROOM-SERVICE (fetchRoomsForReport): {}", t.getMessage());
        throw new ServiceUnavailableException("Room Service is currently unavailable. Location availability report cannot be generated.");
    }

    @CircuitBreaker(name = "userServiceCircuitBreaker", fallbackMethod = "fetchUsersMapFallback")
    private Map<Long, UserDto> fetchUsersMap() {
        List<UserDto> users = userClient.getAllUsers();
        if (users == null) {
            return Collections.emptyMap();
        }
        return users.stream()
                .filter(u -> u.getId() != null)
                .collect(Collectors.toMap(UserDto::getId, Function.identity(), (a, b) -> a));
    }

    public Map<Long, UserDto> fetchUsersMapFallback(Throwable t) {
        log.warn("Circuit breaker fallback triggered for USER-SERVICE (fetchUsersMap): {}", t.getMessage());
        return Collections.emptyMap();
    }

    @CircuitBreaker(name = "roomServiceCircuitBreaker", fallbackMethod = "fetchRoomsMapFallback")
    private Map<Long, RoomDto> fetchRoomsMap() {
        List<RoomDto> rooms = roomClient.getAllRooms();
        if (rooms == null) {
            return Collections.emptyMap();
        }
        return rooms.stream()
                .filter(r -> r.getRoomId() != null)
                .collect(Collectors.toMap(RoomDto::getRoomId, Function.identity(), (a, b) -> a));
    }

    public Map<Long, RoomDto> fetchRoomsMapFallback(Throwable t) {
        log.warn("Circuit breaker fallback triggered for ROOM-SERVICE (fetchRoomsMap): {}", t.getMessage());
        return Collections.emptyMap();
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

    @Override
    public long countActiveBookingsForRoom(Long roomId) {
        return bookingRepository.countByRoomIdAndStatusIgnoreCase(roomId, "CONFIRMED");
    }
}
