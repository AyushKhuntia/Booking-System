package com.example.seatbooking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class SeatBookingApplication {
    public static void main(String[] args) {
        SpringApplication.run(SeatBookingApplication.class, args);
    }
}
