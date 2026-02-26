package com.example.seatbooking.repository;

import com.example.seatbooking.entity.Seat;
import com.example.seatbooking.entity.SeatType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SeatRepository extends JpaRepository<Seat, Long> {
    List<Seat> findByBatchNumber(int batchNumber);

    Optional<Seat> findByAssignedUserId(Long userId);

    List<Seat> findByBatchNumberAndType(int batchNumber, SeatType type);
}
