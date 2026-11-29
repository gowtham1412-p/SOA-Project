package com.starlight.booking.repository;

import com.starlight.booking.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByUserId(Long userId);

    List<Booking> findByRoomId(Long roomId);

    List<Booking> findByRoomIdOrderByCheckInDateDesc(Long roomId);

    List<Booking> findByStatusIgnoreCase(String status);

    long countByRoomIdAndStatusIgnoreCase(Long roomId, String status);

    /**
     * Finds bookings filtered by check-in date or date range.
     */
    @Query("SELECT b FROM Booking b WHERE (:startDate IS NULL OR b.checkInDate >= :startDate) " +
           "AND (:endDate IS NULL OR b.checkInDate <= :endDate) ORDER BY b.checkInDate DESC")
    List<Booking> findByCheckInDateRange(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    /**
     * Finds active CONFIRMED bookings for a room overlapping with the requested date range.
     * Overlap condition:
     * existing.checkInDate < newCheckOutDate AND existing.checkOutDate > newCheckInDate
     */
    @Query("SELECT b FROM Booking b WHERE b.roomId = :roomId AND UPPER(b.status) = 'CONFIRMED' " +
           "AND b.checkInDate < :newCheckOutDate AND b.checkOutDate > :newCheckInDate")
    List<Booking> findOverlappingBookings(
            @Param("roomId") Long roomId,
            @Param("newCheckInDate") LocalDate newCheckInDate,
            @Param("newCheckOutDate") LocalDate newCheckOutDate);

    /**
     * Finds all room IDs that currently have CONFIRMED bookings overlapping with the requested dates.
     */
    @Query("SELECT DISTINCT b.roomId FROM Booking b WHERE UPPER(b.status) = 'CONFIRMED' " +
           "AND b.checkInDate < :checkOutDate AND b.checkOutDate > :checkInDate")
    List<Long> findBookedRoomIdsForDateRange(
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate);

    /**
     * Acquires a PostgreSQL transaction-level advisory lock for the given room ID.
     * Synchronizes concurrent booking attempts for the same room across multiple Booking Service instances,
     * ensuring zero race-condition double-bookings.
     */
    @Query(value = "SELECT pg_advisory_xact_lock(:roomId)", nativeQuery = true)
    Long acquireRoomBookingLock(@Param("roomId") Long roomId);
}
