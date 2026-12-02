package com.verdantleaf.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AddressDtos {
    private AddressDtos() {}

    public record AddressRequest(
            @NotBlank @Size(max = 120) String recipientName,
            @NotBlank @Size(min = 10, max = 20) String phone,
            @NotBlank @Size(max = 255) String line1,
            @Size(max = 255) String line2,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Size(max = 100) String state,
            @NotBlank @Pattern(regexp = "^[1-9][0-9]{5}$", message = "Pincode must be a valid 6-digit Indian postal code") String pincode,
            @Size(max = 40) String label,
            boolean defaultAddress
    ) {}

    public record AddressDto(
            Long id,
            String recipientName,
            String phone,
            String line1,
            String line2,
            String city,
            String state,
            String pincode,
            String label,
            boolean defaultAddress
    ) {}
}
