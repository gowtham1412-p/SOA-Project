package com.starlight.room.repository;

import com.starlight.room.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findByAvailabilityStatusIgnoreCase(String availabilityStatus);

    List<Room> findByRoomTypeContainingIgnoreCase(String roomType);

    List<Room> findByLocationContainingIgnoreCase(String location);
}
