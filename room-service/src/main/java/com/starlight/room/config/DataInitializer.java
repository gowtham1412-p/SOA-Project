package com.starlight.room.config;

import com.starlight.room.entity.Room;
import com.starlight.room.repository.RoomRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final RoomRepository roomRepository;

    public DataInitializer(RoomRepository roomRepository) {
        this.roomRepository = roomRepository;
    }

    @Override
    public void run(String... args) {
        if (roomRepository.count() == 0) {
            log.info("Seeding initial luxury rooms into starlight_room_db...");

            List<Room> initialRooms = List.of(
                    new Room("Presidential Ocean Suite", 550.0, "Oceanfront Wing", "AVAILABLE"),
                    new Room("Deluxe Sunset Room", 280.0, "Sunset Beach Resort", "AVAILABLE"),
                    new Room("Executive Garden Villa", 420.0, "Garden Villa Estate", "AVAILABLE"),
                    new Room("Classic King Room", 195.0, "Main Resort Tower", "AVAILABLE"),
                    new Room("Royal Penthouse Suite", 780.0, "Skyline Palm Tower", "AVAILABLE"),
                    new Room("Standard Queen Room", 150.0, "Lagoon Bay", "AVAILABLE")
            );

            roomRepository.saveAll(initialRooms);
            log.info("Successfully seeded {} luxury rooms into catalog.", initialRooms.size());
        }
    }
}
