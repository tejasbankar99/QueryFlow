package com.queryflow.dto;

import com.queryflow.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDTOs {
    public record RegisterRequest(
            @NotBlank String name,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6) String password,
            Role role,
            String department
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UserSummary(
            Long id,
            String name,
            String email,
            Role role,
            String department,
            boolean active
    ) {}

    public record AuthResponse(
            String token,
            UserSummary user
    ) {}
}
