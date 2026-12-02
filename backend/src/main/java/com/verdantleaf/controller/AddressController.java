package com.verdantleaf.controller;

import com.verdantleaf.dto.AddressDtos.*;
import com.verdantleaf.security.UserPrincipal;
import com.verdantleaf.service.AddressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/addresses")
@RequiredArgsConstructor
public class AddressController {

    private final AddressService addressService;

    @GetMapping
    public ResponseEntity<List<AddressDto>> list(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(addressService.getUserAddresses(principal.getId()));
    }

    @PostMapping
    public ResponseEntity<AddressDto> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AddressRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(addressService.createAddress(principal.getId(), req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AddressDto> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AddressRequest req
    ) {
        return ResponseEntity.ok(addressService.updateAddress(principal.getId(), id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        addressService.deleteAddress(principal.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Address removed."));
    }
}
