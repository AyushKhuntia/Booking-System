package com.example.seatbooking.dto;

import java.time.LocalDate;

public class BookingRequest {
    private Long seatId;
    private LocalDate date;

    public Long getSeatId() {
        return seatId;
    }

    public void setSeatId(Long seatId) {
        this.seatId = seatId;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }
}
