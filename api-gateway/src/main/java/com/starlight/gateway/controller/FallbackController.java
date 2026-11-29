package com.starlight.gateway.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ServerWebExchange;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/fallback")
public class FallbackController {

    private static final Logger log = LoggerFactory.getLogger(FallbackController.class);

    @RequestMapping("/room-service")
    public ResponseEntity<Map<String, Object>> roomServiceFallback(ServerWebExchange exchange) {
        log.warn("Circuit Breaker triggered fallback for ROOM-SERVICE. Request path: {}",
                exchange.getRequest().getURI().getPath());
        return createFallbackResponse(
                "ROOM-SERVICE",
                "Room Service is currently unavailable or experiencing heavy load. Please try again shortly."
        );
    }

    @RequestMapping("/booking-service")
    public ResponseEntity<Map<String, Object>> bookingServiceFallback(ServerWebExchange exchange) {
        log.warn("Circuit Breaker triggered fallback for BOOKING-SERVICE. Request path: {}",
                exchange.getRequest().getURI().getPath());
        return createFallbackResponse(
                "BOOKING-SERVICE",
                "Booking Service is currently unavailable or experiencing heavy load. Please try again shortly."
        );
    }

    @RequestMapping("/user-service")
    public ResponseEntity<Map<String, Object>> userServiceFallback(ServerWebExchange exchange) {
        log.warn("Circuit Breaker triggered fallback for USER-SERVICE. Request path: {}",
                exchange.getRequest().getURI().getPath());
        return createFallbackResponse(
                "USER-SERVICE",
                "User Authentication Service is currently unavailable. Please try again shortly."
        );
    }

    private ResponseEntity<Map<String, Object>> createFallbackResponse(String serviceName, String userMessage) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", LocalDateTime.now().toString());
        body.put("status", HttpStatus.SERVICE_UNAVAILABLE.value());
        body.put("error", "Service Unavailable");
        body.put("service", serviceName);
        body.put("circuitBreaker", "OPEN / TIMEOUT");
        body.put("message", userMessage);
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
    }
}
