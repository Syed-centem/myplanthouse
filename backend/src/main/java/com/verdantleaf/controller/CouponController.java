package com.verdantleaf.controller;

import com.verdantleaf.dto.CouponDtos.ApplyCouponRequest;
import com.verdantleaf.dto.CouponDtos.CouponDiscountResponse;
import com.verdantleaf.service.CouponService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/coupons")
@RequiredArgsConstructor
public class CouponController {

    private final CouponService couponService;

    @PostMapping("/apply")
    public ResponseEntity<CouponDiscountResponse> applyCoupon(@Valid @RequestBody ApplyCouponRequest req) {
        return ResponseEntity.ok(couponService.applyCoupon(req));
    }
}
