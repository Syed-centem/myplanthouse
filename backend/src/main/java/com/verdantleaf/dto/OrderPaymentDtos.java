package com.verdantleaf.dto;

import com.verdantleaf.entity.Order;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class OrderPaymentDtos {
    private OrderPaymentDtos() {}

    public record CheckoutItemInput(
            @NotNull Long productId,
            Long variantId,
            @Min(1) int quantity
    ) {}

    public record CreateOrderRequest(
            @NotNull Long addressId,
            @NotNull Order.PaymentMethod paymentMethod,
            @NotNull Order.DeliveryMethod deliveryMethod,
            String couponCode,
            String giftNote,
            boolean ecoWrap,
            int pointsToRedeem,
            @Valid List<CheckoutItemInput> items
    ) {}

    public record OrderItemDto(
            Long id,
            Long productId,
            String productName,
            String variantLabel,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal
    ) {}

    public record OrderDto(
            Long id,
            String orderNumber,
            String customerName,
            String customerEmail,
            Order.OrderStatus status,
            Order.PaymentMethod paymentMethod,
            Order.PaymentStatus paymentStatus,
            Order.DeliveryMethod deliveryMethod,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal shippingAmount,
            BigDecimal totalAmount,
            String couponCode,
            String razorpayOrderId,
            String razorpayPaymentId,
            String shippingName,
            String shippingPhone,
            String shippingAddress,
            String shippingPincode,
            String trackingNotes,
            String giftNote,
            boolean ecoWrap,
            int pointsRedeemed,
            BigDecimal pointsDiscount,
            Instant createdAt,
            Instant updatedAt,
            List<OrderItemDto> items
    ) {}

    public record CancelReturnRequest(
            String reason
    ) {}

    public record CreateRazorpayOrderRequest(
            @NotNull Long addressId,
            @NotNull Order.DeliveryMethod deliveryMethod,
            String couponCode,
            String giftNote,
            boolean ecoWrap,
            int pointsToRedeem,
            @Valid List<CheckoutItemInput> items
    ) {}

    public record RazorpayOrderResponse(
            String orderNumber,
            String razorpayOrderId,
            long amountPaise,
            String currency,
            String keyId,
            BigDecimal totalAmount,
            boolean demoMode
    ) {}

    public record VerifyPaymentRequest(
            @NotBlank String orderNumber,
            @NotBlank String razorpayOrderId,
            @NotBlank String razorpayPaymentId,
            @NotBlank String razorpaySignature
    ) {}

    public record UpdateOrderStatusRequest(
            @NotNull Order.OrderStatus status,
            String trackingNotes
    ) {}

    public record AdminAnalyticsDto(
            BigDecimal totalRevenue,
            long totalOrders,
            long totalProducts,
            long lowStockCount,
            long totalCustomers,
            Map<String, Long> ordersByStatus,
            List<OrderDto> recentOrders
    ) {}
}
