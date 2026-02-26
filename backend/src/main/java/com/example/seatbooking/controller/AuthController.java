package com.example.seatbooking.controller;

import com.example.seatbooking.dto.JwtResponse;
import com.example.seatbooking.dto.LoginRequest;
import com.example.seatbooking.dto.MessageResponse;
import com.example.seatbooking.entity.AppUser;
import com.example.seatbooking.entity.Role;
import com.example.seatbooking.repository.UserRepository;
import com.example.seatbooking.security.JwtUtils;
import com.example.seatbooking.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    @Autowired
    AuthenticationManager authenticationManager;

    @Autowired
    UserRepository userRepository;

    @Autowired
    PasswordEncoder encoder;

    @Autowired
    JwtUtils jwtUtils;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginRequest.getUsername(), loginRequest.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = jwtUtils.generateJwtToken(authentication);

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        String role = userDetails.getAuthorities().stream()
                .findFirst().get().getAuthority();

        return ResponseEntity.ok(new JwtResponse(jwt,
                userDetails.getId(),
                userDetails.getUsername(),
                role,
                userDetails.getBatchNumber()));
    }

    // A helper method for creating fake users/admins during testing
    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@RequestParam String username, @RequestParam String password,
            @RequestParam int batchNumber, @RequestParam String role) {
        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Error: Username is already taken!"));
        }

        Role userRole = Role.USER;
        if (role != null && role.equalsIgnoreCase("admin")) {
            userRole = Role.ADMIN;
        }

        AppUser user = new AppUser(username, encoder.encode(password), userRole, batchNumber);
        userRepository.save(user);

        return ResponseEntity.ok(new MessageResponse("User registered successfully!"));
    }
}
