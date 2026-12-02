package com.verdantleaf.service;

import com.verdantleaf.dto.CouponDtos.*;
import com.verdantleaf.entity.Coupon;
import com.verdantleaf.entity.Order;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.CouponRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class CouponService {

    public static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("999.00");
    public static final BigDecimal STANDARD_SHIPPING_FEE = new BigDecimal("99.00");
    public static final BigDecimal EXPRESS_SHIPPING_FEE = new BigDecimal("199.00");

    private final CouponRepository couponRepository;

    public record PricingResult(
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal shippingAmount,
            BigDecimal totalAmount,
            Coupon appliedCoupon
    ) {}

    @Transactional(readOnly = true)
    public CouponDiscountResponse applyCoupon(ApplyCouponRequest req) {
        Order.DeliveryMethod delivery = "EXPRESS".equalsIgnoreCase(req.deliveryMethod())
                ? Order.DeliveryMethod.EXPRESS
                : Order.DeliveryMethod.STANDARD;

        PricingResult pricing = calculatePricing(req.subtotal(), req.code(), delivery, true);
        Coupon c = pricing.appliedCoupon();
        return new CouponDiscountResponse(
                c.getCode(),
                c.getDescription(),
                pricing.discountAmount(),
                pricing.shippingAmount(),
                pricing.shippingAmount().compareTo(BigDecimal.ZERO) == 0
        );
    }

    public PricingResult calculatePricing(BigDecimal subtotal, String couponCode, Order.DeliveryMethod deliveryMethod, boolean requireCoupon) {
        BigDecimal baseShipping = computeBaseShipping(subtotal, deliveryMethod);

        if (couponCode == null || couponCode.isBlank()) {
            if (requireCoupon) {
                throw ApiException.badRequest("Please enter a promo code.");
            }
            return new PricingResult(subtotal, BigDecimal.ZERO, baseShipping, subtotal.add(baseShipping), null);
        }

        Coupon coupon = couponRepository.findByCodeIgnoreCase(couponCode.trim())
                .orElseThrow(() -> ApiException.badRequest("Promo code '" + couponCode.trim().toUpperCase() + "' is invalid."));

        validateCoupon(coupon, subtotal);

        BigDecimal discount = BigDecimal.ZERO;
        BigDecimal finalShipping = baseShipping;

        switch (coupon.getDiscountType()) {
            case PERCENTAGE -> {
                discount = subtotal.multiply(coupon.getDiscountValue())
                        .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                if (coupon.getMaxDiscountAmount() != null && discount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
                    discount = coupon.getMaxDiscountAmount();
                }
            }
            case FIXED -> discount = coupon.getDiscountValue().min(subtotal);
            case FREE_SHIPPING -> {
                finalShipping = BigDecimal.ZERO;
            }
        }

        BigDecimal total = subtotal.subtract(discount).max(BigDecimal.ZERO).add(finalShipping);
        return new PricingResult(subtotal, discount, finalShipping, total, coupon);
    }

    public BigDecimal computeBaseShipping(BigDecimal subtotal, Order.DeliveryMethod deliveryMethod) {
        if (deliveryMethod == Order.DeliveryMethod.EXPRESS) {
            return EXPRESS_SHIPPING_FEE;
        }
        return subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0 ? BigDecimal.ZERO : STANDARD_SHIPPING_FEE;
    }

    private void validateCoupon(Coupon coupon, BigDecimal subtotal) {
        if (!coupon.isActive()) {
            throw ApiException.badRequest("This promo code is currently inactive.");
        }
        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("This promo code has expired.");
        }
        if (coupon.getUsageLimit() != null && coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw ApiException.badRequest("This promo code has reached its redemption limit.");
        }
        if (subtotal.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw ApiException.badRequest("Minimum order of ₹" + coupon.getMinOrderAmount().intValue() + " required for code " + coupon.getCode() + ".");
        }
    }
}
