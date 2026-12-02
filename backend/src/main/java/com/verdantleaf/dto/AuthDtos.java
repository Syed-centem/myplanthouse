package com.verdantleaf.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,

            @Size(max = 20)
            String phone,

            @Size(max = 32)
            String referralCode
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @Size(max = 20)
            String phone,

            @Size(max = 32)
            String referralCode
    ) {}

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String phone,
            String role,
            int leafPoints,
            String referralCode
    ) {}

    public record AuthResponse(
            String accessToken,
            UserDto user
    ) {}
}
