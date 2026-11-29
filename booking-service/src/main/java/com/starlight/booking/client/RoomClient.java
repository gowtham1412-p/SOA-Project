package com.starlight.booking.client;

import com.starlight.booking.dto.RoomDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "ROOM-SERVICE")
public interface RoomClient {

    @GetMapping("/rooms")
    List<RoomDto> getAllRooms();

    @GetMapping("/rooms/{id}")
    RoomDto getRoomById(@PathVariable("id") Long id);
}
