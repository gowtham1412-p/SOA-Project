package com.starlight.room.service;

import com.starlight.room.entity.Room;

import java.time.LocalDate;
import java.util.List;

public interface RoomService {

    Room createRoom(Room room);

    Room getRoomById(Long roomId);

    List<Room> getAllRooms();

    List<Room> getAvailableRooms(LocalDate checkIn, LocalDate checkOut);

    List<Room> searchRooms(
            String roomType,
            Double minPrice,
            Double maxPrice,
            String location,
            LocalDate checkIn,
            LocalDate checkOut);

    Room updateRoom(Long roomId, Room roomDetails);

    void deleteRoom(Long roomId);
}
