package com.example.seatbooking.dto;

public class JwtResponse {
    private String token;
    private String type = "Bearer";
    private Long id;
    private String username;
    private String role;
    private int batchNumber;

    public JwtResponse(String token, Long id, String username, String role, int batchNumber) {
        this.token = token;
        this.id = id;
        this.username = username;
        this.role = role;
        this.batchNumber = batchNumber;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getType() {
        return type;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public int getBatchNumber() {
        return batchNumber;
    }
}
