package com.starlight.room;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import org.mockito.Mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestOperations;

import com.starlight.room.controller.RoomController;
import com.starlight.room.entity.Room;
import com.starlight.room.exception.BadRequestException;
import com.starlight.room.exception.ConflictException;
import com.starlight.room.exception.ForbiddenException;
import com.starlight.room.repository.RoomRepository;
import com.starlight.room.service.impl.RoomServiceImpl;

@ExtendWith(MockitoExtension.class)
class RoomRbacAndDeleteTest {

    @Mock
    private RoomRepository roomRepository;

    @Mock
    private RestOperations restTemplate;

    private RoomServiceImpl roomService;
    private RoomController roomController;

    @BeforeEach
    void setUp() {
        roomService = new RoomServiceImpl(roomRepository, restTemplate);
        ReflectionTestUtils.setField(roomService, "bookingServiceUrl", "http://localhost:8082");
        roomController = new RoomController(roomService);
    }

    @Test
    void nonAdminCannotCreateUpdateOrDeleteRooms() {
        Room room = new Room(1L, "Deluxe Suite", 300.0, "Oceanfront Wing", "AVAILABLE");
        assertThrows(ForbiddenException.class, () -> roomController.createRoom(room, "USER"));
        assertThrows(ForbiddenException.class, () -> roomController.updateRoom(1L, room, "USER"));
        assertThrows(ForbiddenException.class, () -> roomController.deleteRoom(1L, "USER"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void deleteRoomThrowsConflictWhenActiveBookingsExist() {
        Room room = new Room(1L, "Ocean Suite", 450.0, "Oceanfront Wing", "AVAILABLE");
        when(roomRepository.findById(1L)).thenReturn(Optional.of(room));
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                isNull(),
                any(ParameterizedTypeReference.class)
        )).thenReturn(ResponseEntity.ok(Map.of("roomId", 1L, "activeBookings", 2L)));

        assertThrows(ConflictException.class, () -> roomService.deleteRoom(1L));
        verify(roomRepository, never()).delete(any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void deleteRoomSucceedsWhenNoActiveBookingsExist() {
        Room room = new Room(2L, "Garden Villa", 350.0, "Garden Estate", "AVAILABLE");
        when(roomRepository.findById(2L)).thenReturn(Optional.of(room));
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                isNull(),
                any(ParameterizedTypeReference.class)
        )).thenReturn(ResponseEntity.ok(Map.of("roomId", 2L, "activeBookings", 0L)));

        roomController.deleteRoom(2L, "ADMIN");
        verify(roomRepository).delete(room);
    }

    @Test
    void searchRoomsFiltersByRoomTypePriceAndLocation() {
        Room r1 = new Room(1L, "Presidential Ocean Suite", 550.0, "Oceanfront Wing", "AVAILABLE");
        Room r2 = new Room(2L, "Deluxe Sunset Room", 280.0, "Sunset Beach Resort", "AVAILABLE");
        Room r3 = new Room(3L, "Executive Garden Villa", 420.0, "Garden Villa Estate", "AVAILABLE");
        when(roomRepository.findAll()).thenReturn(List.of(r1, r2, r3));

        // Filter by roomType "Deluxe"
        List<Room> byType = roomService.searchRooms("Deluxe", null, null, null, null, null);
        assertEquals(1, byType.size());
        assertEquals(2L, byType.get(0).getRoomId());

        // Filter by price range: 300 to 600
        List<Room> byPrice = roomService.searchRooms(null, 300.0, 600.0, null, null, null);
        assertEquals(2, byPrice.size());

        // Filter by location "Oceanfront"
        List<Room> byLoc = roomService.searchRooms(null, null, null, "Oceanfront", null, null);
        assertEquals(1, byLoc.size());
        assertEquals("Oceanfront Wing", byLoc.get(0).getLocation());
    }

    @Test
    void searchRoomsValidatesDatesCorrectly() {
        LocalDate today = LocalDate.now();
        // check-in in the past
        assertThrows(BadRequestException.class, ()
                -> roomService.searchRooms(null, null, null, null, today.minusDays(1), today.plusDays(2)));

        // check-out not after check-in
        assertThrows(BadRequestException.class, ()
                -> roomService.searchRooms(null, null, null, null, today.plusDays(2), today.plusDays(1)));

        // one date provided without the other
        assertThrows(BadRequestException.class, ()
                -> roomService.searchRooms(null, null, null, null, today.plusDays(1), null));

        // minPrice > maxPrice
        assertThrows(BadRequestException.class, ()
                -> roomService.searchRooms(null, 500.0, 200.0, null, null, null));
    }

    @Test
    void searchRoomsExcludesBookedRoomsForDates() {
        LocalDate in = LocalDate.now().plusDays(5);
        LocalDate out = LocalDate.now().plusDays(10);
        Room r1 = new Room(1L, "Ocean Suite", 500.0, "Oceanfront Wing", "AVAILABLE");
        Room r2 = new Room(2L, "Sunset Suite", 300.0, "Sunset Wing", "AVAILABLE");

        when(roomRepository.findByAvailabilityStatusIgnoreCase("AVAILABLE")).thenReturn(List.of(r1, r2));
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                isNull(),
                any(ParameterizedTypeReference.class)
        )).thenReturn(ResponseEntity.ok(List.of(1L))); // room 1 is booked

        List<Room> available = roomService.searchRooms("Suite", null, null, null, in, out);
        assertEquals(1, available.size());
        assertEquals(2L, available.get(0).getRoomId());
    }

    @Test
    void getInstanceInfoReturnsInstanceDetails() {
        ReflectionTestUtils.setField(roomController, "serverPort", "8081");
        ReflectionTestUtils.setField(roomController, "applicationName", "room-service");

        Map<String, Object> info = roomController.getInstanceInfo().getBody();
        assertEquals("room-service", info.get("service"));
        assertEquals("8081", info.get("port"));
        assertEquals("room-service:8081", info.get("instanceId"));
    }
}
