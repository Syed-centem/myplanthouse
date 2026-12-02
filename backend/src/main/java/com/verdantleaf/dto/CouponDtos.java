package com.verdantleaf.dto;

import com.verdantleaf.entity.Coupon;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;

public final class CouponDtos {
    private CouponDtos() {}

    public record ApplyCouponRequest(
            @NotBlank String code,
            @NotNull @DecimalMin("0.00") BigDecimal subtotal,
            String deliveryMethod
    ) {}

    public record CouponDiscountResponse(
            String code,
            String description,
            BigDecimal discountAmount,
            BigDecimal shippingAmount,
            boolean freeShipping
    ) {}

    public record CouponDto(
            Long id,
            String code,
            String description,
            Coupon.DiscountType discountType,
            BigDecimal discountValue,
            BigDecimal minOrderAmount,
            BigDecimal maxDiscountAmount,
            boolean active,
            Integer usageLimit,
            int usedCount,
            Instant expiresAt
    ) {}

    public record AdminCouponRequest(
            @NotBlank String code,
            String description,
            @NotNull Coupon.DiscountType discountType,
            @NotNull @DecimalMin("0.01") BigDecimal discountValue,
            @NotNull @DecimalMin("0.00") BigDecimal minOrderAmount,
            BigDecimal maxDiscountAmount,
            boolean active,
            Integer usageLimit,
            Instant expiresAt
    ) {}
}
