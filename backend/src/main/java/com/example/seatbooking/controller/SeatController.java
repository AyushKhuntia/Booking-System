package com.example.seatbooking.controller;

import com.example.seatbooking.dto.BookingRequest;
import com.example.seatbooking.dto.MessageResponse;
import com.example.seatbooking.dto.SeatRequest;
import com.example.seatbooking.entity.AppUser;
import com.example.seatbooking.entity.Booking;
import com.example.seatbooking.entity.Seat;
import com.example.seatbooking.security.UserDetailsImpl;
import com.example.seatbooking.service.SeatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/seats")
public class SeatController {

    @Autowired
    private SeatService seatService;

    @GetMapping("/recent")
    public ResponseEntity<?> getRecentActivity() {
        List<Booking> recent = seatService.getRecentBookings();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Booking b : recent) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", b.getId());
            item.put("username", b.getUser().getUsername());
            item.put("seatNumber", b.getSeat().getSeatNumber());
            item.put("seatType", b.getSeat().getType().name());
            item.put("batchNumber", b.getSeat().getBatchNumber());
            item.put("date", b.getBookingDate().toString());
            result.add(item);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/batch/{batchNumber}")
    public ResponseEntity<?> getSeatsForBatch(@PathVariable int batchNumber, @RequestParam String date) {
        LocalDate parsedDate = LocalDate.parse(date);

        List<Seat> seats = seatService.getSeatsByBatch(batchNumber, parsedDate);
        List<Booking> bookings = seatService.getBookingsByBatchAndDate(batchNumber, parsedDate);

        // Manually build safe JSON map (prevents Hibernate lazy-loading proxy errors)
        List<Map<String, Object>> seatsList = new ArrayList<>();
        for (Seat s : seats) {
            Map<String, Object> seatMap = new HashMap<>();
            seatMap.put("id", s.getId());
            seatMap.put("seatNumber", s.getSeatNumber());
            seatMap.put("batchNumber", s.getBatchNumber());
            seatMap.put("type", s.getType().name());

            AppUser assigned = s.getAssignedUser();
            if (assigned != null) {
                Map<String, Object> userMap = new HashMap<>();
                userMap.put("id", assigned.getId());
                userMap.put("username", assigned.getUsername());
                seatMap.put("assignedUser", userMap);
            } else {
                seatMap.put("assignedUser", null);
            }
            seatsList.add(seatMap);
        }

        // Map of seatId -> booking info
        Map<Long, Map<String, Object>> bookingsMap = new HashMap<>();
        for (Booking b : bookings) {
            Map<String, Object> bInfo = new HashMap<>();
            bInfo.put("bookingId", b.getId());
            bInfo.put("username", b.getUser().getUsername());
            bInfo.put("userId", b.getUser().getId());
            bookingsMap.put(b.getSeat().getId(), bInfo);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("seats", seatsList);
        response.put("bookings", bookingsMap);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/book")
    public ResponseEntity<?> bookSeat(@RequestBody BookingRequest request) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                    .getPrincipal();
            Booking booking = seatService.bookSeat(request, userDetails.getUsername());
            return ResponseEntity.ok(new MessageResponse("Seat booked successfully!"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/admin/create")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createSeat(@RequestBody SeatRequest request) {
        try {
            Seat seat = seatService.createSeat(request);
            return ResponseEntity.ok(new MessageResponse("Seat created successfully!"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }
}
