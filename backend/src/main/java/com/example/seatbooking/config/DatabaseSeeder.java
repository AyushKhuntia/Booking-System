package com.example.seatbooking.config;

import com.example.seatbooking.dto.SeatRequest;
import com.example.seatbooking.entity.AppUser;
import com.example.seatbooking.entity.Role;
import com.example.seatbooking.entity.SeatType;
import com.example.seatbooking.repository.UserRepository;
import com.example.seatbooking.service.SeatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SeatService seatService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        if (userRepository.count() == 0) {
            // Create Admin
            AppUser admin = new AppUser("admin", passwordEncoder.encode("admin"), Role.ADMIN, 1);
            userRepository.save(admin);

            // Create some basic users for testing
            AppUser u1 = new AppUser("user1", passwordEncoder.encode("pass"), Role.USER, 1);
            AppUser u2 = new AppUser("user2", passwordEncoder.encode("pass"), Role.USER, 2);
            userRepository.save(u1);
            userRepository.save(u2);

            // Generate seats for Batch 1 and Batch 2
            for (int batch = 1; batch <= 2; batch++) {
                // 30 Designated
                for (int i = 1; i <= 30; i++) {
                    SeatRequest sr = new SeatRequest();
                    sr.setBatchNumber(batch);
                    sr.setSeatNumber("B" + batch + "-D" + i);
                    sr.setType(SeatType.DESIGNATED);

                    if (batch == 1 && i == 1)
                        sr.setAssignedUsername(u1.getUsername());
                    if (batch == 2 && i == 1)
                        sr.setAssignedUsername(u2.getUsername());

                    seatService.createSeat(sr);
                }

                // 10 Floater Seats
                for (int i = 1; i <= 10; i++) {
                    SeatRequest sr = new SeatRequest();
                    sr.setBatchNumber(batch);
                    sr.setSeatNumber("B" + batch + "-F" + i);
                    sr.setType(SeatType.FLOATER);
                    seatService.createSeat(sr);
                }
            }
            System.out.println("Database Seeding Completed.");
        }
    }
}
