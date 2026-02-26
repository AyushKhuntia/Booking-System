package com.example.seatbooking.service;

import com.example.seatbooking.dto.BookingRequest;
import com.example.seatbooking.dto.SeatRequest;
import com.example.seatbooking.entity.AppUser;
import com.example.seatbooking.entity.Booking;
import com.example.seatbooking.entity.Seat;
import com.example.seatbooking.entity.SeatType;
import com.example.seatbooking.repository.BookingRepository;
import com.example.seatbooking.repository.SeatRepository;
import com.example.seatbooking.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class SeatService {

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<Booking> getRecentBookings() {
        List<Booking> bookings = bookingRepository.findTop20ByOrderByIdDesc();
        for (Booking b : bookings) {
            b.getUser().getUsername();
            b.getSeat().getSeatNumber();
        }
        return bookings;
    }

    @Transactional(readOnly = true)
    public List<Seat> getSeatsByBatch(int batchNumber, LocalDate date) {
        List<Seat> seats = seatRepository.findByBatchNumber(batchNumber);
        // Force initialization of lazy-loaded assignedUser
        for (Seat s : seats) {
            if (s.getAssignedUser() != null) {
                s.getAssignedUser().getUsername();
            }
        }
        return seats;
    }

    @Transactional(readOnly = true)
    public List<Booking> getBookingsByBatchAndDate(int batchNumber, LocalDate date) {
        List<Booking> bookings = bookingRepository.findByBookingDateAndSeatBatchNumber(date, batchNumber);
        // Force initialization of lazy-loaded user and seat
        for (Booking b : bookings) {
            b.getUser().getUsername();
            b.getSeat().getId();
        }
        return bookings;
    }

    @Transactional
    @CacheEvict(value = { "seatsCache", "bookingsCache" }, allEntries = true)
    public Seat createSeat(SeatRequest request) {
        AppUser assignedUser = null;
        if (request.getType() == SeatType.DESIGNATED && request.getAssignedUsername() != null
                && !request.getAssignedUsername().isEmpty()) {
            assignedUser = userRepository.findByUsername(request.getAssignedUsername())
                    .orElseThrow(() -> new RuntimeException("Assigned user not found"));

            // Check if user already has a designated seat
            if (seatRepository.findByAssignedUserId(assignedUser.getId()).isPresent()) {
                throw new RuntimeException("User already has a designated seat.");
            }
        }

        Seat seat = new Seat(request.getSeatNumber(), request.getBatchNumber(), request.getType(), assignedUser);
        return seatRepository.save(seat);
    }

    @Transactional
    @CacheEvict(value = { "seatsCache", "bookingsCache" }, allEntries = true)
    public Booking bookSeat(BookingRequest request, String username) {
        AppUser user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Seat seat = seatRepository.findById(request.getSeatId())
                .orElseThrow(() -> new RuntimeException("Seat not found"));

        LocalDate bookingDate = request.getDate();
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();

        // Check if date is in the past
        if (bookingDate.isBefore(today)) {
            throw new RuntimeException("Cannot book for past dates.");
        }

        // Rule: Maximum 1 booking per batch/date
        if (bookingRepository.existsByUserIdAndBookingDate(user.getId(), bookingDate)) {
            throw new RuntimeException("User has already booked a seat for this date.");
        }

        // Rule: Ensure seat is not already booked
        if (bookingRepository.existsBySeatIdAndBookingDate(seat.getId(), bookingDate)) {
            throw new RuntimeException("Seat is already booked for this date.");
        }

        if (seat.getType() == SeatType.DESIGNATED) {
            // Designated seats can only be booked by the assigned user
            if (seat.getAssignedUser() == null || !seat.getAssignedUser().getId().equals(user.getId())) {
                throw new RuntimeException("Cannot book another user's designated seat.");
            }
        } else if (seat.getType() == SeatType.FLOATER) {
            // Floater rule: after 3 PM on previous day
            if (bookingDate.isEqual(today)) {
                // Booking for today. Was it after 3PM yesterday? Yes, by default since it's
                // today.
                // Technically fine.
            } else if (bookingDate.isEqual(today.plusDays(1))) {
                if (now.getHour() < 15) {
                    throw new RuntimeException("Floater seats for tomorrow can only be booked after 3:00 PM today.");
                }
            } else {
                throw new RuntimeException("Floater seats can only be booked maximum 1 day in advance.");
            }
        }

        Booking booking = new Booking(user, seat, bookingDate);
        return bookingRepository.save(booking);
    }
}
