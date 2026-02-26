package com.example.seatbooking.repository;

import com.example.seatbooking.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    // Find all bookings for a specific date and batch
    List<Booking> findByBookingDateAndSeatBatchNumber(LocalDate bookingDate, int batchNumber);

    // Check if user already booked a seat on this date
    boolean existsByUserIdAndBookingDate(Long userId, LocalDate bookingDate);

    // Check if the seat is already booked on this date
    boolean existsBySeatIdAndBookingDate(Long seatId, LocalDate bookingDate);

    // Find specific booking
    Optional<Booking> findBySeatIdAndBookingDate(Long seatId, LocalDate bookingDate);

    // Recent bookings for activity feed
    List<Booking> findTop20ByOrderByIdDesc();
}
