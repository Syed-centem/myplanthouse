package com.verdantleaf.service;

import com.verdantleaf.dto.OrderPaymentDtos.*;
import com.verdantleaf.entity.*;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final AddressRepository addressRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final CouponRepository couponRepository;
    private final AuthService authService;
    private final CouponService couponService;
    private final LoyaltyService loyaltyService;

    @Transactional
    public OrderDto createCodOrder(Long userId, CreateOrderRequest req) {
        if (req.paymentMethod() != Order.PaymentMethod.COD) {
            throw ApiException.badRequest("Use Razorpay payment endpoint for online payments.");
        }
        Order order = buildOrderFromDb(userId, req.addressId(), Order.PaymentMethod.COD, req.deliveryMethod(),
                req.couponCode(), req.giftNote(), req.ecoWrap(), req.pointsToRedeem(), req.items());
        order.setStatus(Order.OrderStatus.PLACED);
        order.setPaymentStatus(Order.PaymentStatus.PENDING);
        order.setTrackingNotes("Order placed with Cash on Delivery. Preparing breathable packaging.");

        deductStockAndFinalize(order);
        if (order.getPointsRedeemed() > 0) {
            loyaltyService.deductPoints(order.getUser(), order.getPointsRedeemed(),
                    "Redeemed on order " + order.getOrderNumber(), order.getOrderNumber());
        }
        order = orderRepository.save(order);
        cartItemRepository.deleteByUserId(userId);
        incrementCouponUsage(order.getCouponCode());
        return toDto(order);
    }

    @Transactional
    public Order createPendingRazorpayOrder(Long userId, CreateRazorpayOrderRequest req) {
        Order order = buildOrderFromDb(userId, req.addressId(), Order.PaymentMethod.RAZORPAY, req.deliveryMethod(),
                req.couponCode(), req.giftNote(), req.ecoWrap(), req.pointsToRedeem(), req.items());
        order.setStatus(Order.OrderStatus.PENDING_PAYMENT);
        order.setPaymentStatus(Order.PaymentStatus.PENDING);
        order.setTrackingNotes("Awaiting payment confirmation.");
        return orderRepository.save(order);
    }

    @Transactional
    public void deductStockAndFinalize(Order order) {
        if (order.isStockDeducted()) {
            return;
        }
        for (OrderItem item : order.getItems()) {
            Product product = productRepository.findById(item.getProduct().getId())
                    .orElseThrow(() -> ApiException.notFound("Product no longer exists."));

            if (item.getVariantId() != null) {
                ProductVariant variant = variantRepository.findById(item.getVariantId())
                        .orElseThrow(() -> ApiException.notFound("Selected variant no longer exists."));
                if (variant.getStockQuantity() < item.getQuantity()) {
                    throw ApiException.conflict("Insufficient stock for " + product.getName() + " (" + variant.getSizeLabel() + ").");
                }
                variant.setStockQuantity(variant.getStockQuantity() - item.getQuantity());
                variantRepository.save(variant);
            }

            if (product.getStockQuantity() < item.getQuantity()) {
                throw ApiException.conflict("Insufficient stock for " + product.getName() + ".");
            }
            product.setStockQuantity(product.getStockQuantity() - item.getQuantity());
            productRepository.save(product);
        }
        order.setStockDeducted(true);
    }

    @Transactional
    public void incrementCouponUsage(String couponCode) {
        if (couponCode != null && !couponCode.isBlank()) {
            couponRepository.findByCodeIgnoreCase(couponCode).ifPresent(coupon -> {
                coupon.setUsedCount(coupon.getUsedCount() + 1);
                couponRepository.save(coupon);
            });
        }
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getUserOrders(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderDto getUserOrder(Long userId, String orderNumber) {
        Order order = orderRepository.findByOrderNumberAndUserId(orderNumber, userId)
                .orElseThrow(() -> ApiException.notFound("Order not found."));
        return toDto(order);
    }

    @Transactional
    public OrderDto cancelOrder(Long userId, String orderNumber, CancelReturnRequest req) {
        Order order = orderRepository.findByOrderNumberAndUserId(orderNumber, userId)
                .orElseThrow(() -> ApiException.notFound("Order not found."));

        if (order.getStatus() == Order.OrderStatus.SHIPPED ||
                order.getStatus() == Order.OrderStatus.OUT_FOR_DELIVERY ||
                order.getStatus() == Order.OrderStatus.DELIVERED ||
                order.getStatus() == Order.OrderStatus.CANCELLED) {
            throw ApiException.badRequest("This order can no longer be cancelled directly.");
        }

        if (order.isStockDeducted()) {
            for (OrderItem item : order.getItems()) {
                productRepository.findById(item.getProduct().getId()).ifPresent(p -> {
                    p.setStockQuantity(p.getStockQuantity() + item.getQuantity());
                    productRepository.save(p);
                });
                if (item.getVariantId() != null) {
                    variantRepository.findById(item.getVariantId()).ifPresent(v -> {
                        v.setStockQuantity(v.getStockQuantity() + item.getQuantity());
                        variantRepository.save(v);
                    });
                }
            }
            order.setStockDeducted(false);
        }

        order.setStatus(Order.OrderStatus.CANCELLED);
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            order.setPaymentStatus(Order.PaymentStatus.REFUNDED);
        }
        String reason = req != null && req.reason() != null && !req.reason().isBlank() ? req.reason().trim() : "Cancelled by customer";
        order.setTrackingNotes("Cancelled: " + reason);
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public OrderDto requestReturn(Long userId, String orderNumber, CancelReturnRequest req) {
        Order order = orderRepository.findByOrderNumberAndUserId(orderNumber, userId)
                .orElseThrow(() -> ApiException.notFound("Order not found."));

        if (order.getStatus() != Order.OrderStatus.DELIVERED) {
            throw ApiException.badRequest("Returns can only be requested for delivered orders.");
        }

        order.setStatus(Order.OrderStatus.RETURN_REQUESTED);
        String reason = req != null && req.reason() != null && !req.reason().isBlank() ? req.reason().trim() : "Live-arrival / quality review";
        order.setTrackingNotes("Return requested: " + reason);
        return toDto(orderRepository.save(order));
    }

    private Order buildOrderFromDb(
            Long userId,
            Long addressId,
            Order.PaymentMethod paymentMethod,
            Order.DeliveryMethod deliveryMethod,
            String couponCode,
            String giftNote,
            boolean ecoWrap,
            int requestedPoints,
            List<CheckoutItemInput> requestedItems
    ) {
        User user = authService.getActiveUser(userId);
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> ApiException.badRequest("Selected delivery address not found."));

        List<CheckoutItemInput> sourceItems = requestedItems;
        if (sourceItems == null || sourceItems.isEmpty()) {
            List<CartItem> cartItems = cartItemRepository.findByUserIdOrderByCreatedAtDesc(userId);
            if (cartItems.isEmpty()) {
                throw ApiException.badRequest("Your cart is empty.");
            }
            sourceItems = cartItems.stream()
                    .map(ci -> new CheckoutItemInput(ci.getProduct().getId(), ci.getVariant() != null ? ci.getVariant().getId() : null, ci.getQuantity()))
                    .toList();
        }

        List<OrderItem> orderItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (CheckoutItemInput input : sourceItems) {
            Product product = productRepository.findByIdAndActiveTrue(input.productId())
                    .orElseThrow(() -> ApiException.notFound("One or more items in your cart are no longer available."));

            ProductVariant variant = null;
            if (input.variantId() != null) {
                variant = variantRepository.findByIdAndProductId(input.variantId(), product.getId())
                        .orElseThrow(() -> ApiException.badRequest("Invalid planter/size variant selected."));
            } else if (product.getVariants() != null && !product.getVariants().isEmpty()) {
                variant = product.getVariants().get(0);
            }

            int available = variant != null ? variant.getStockQuantity() : product.getStockQuantity();
            if (available < input.quantity()) {
                throw ApiException.conflict("Only " + available + " units available for " + product.getName() + ".");
            }

            BigDecimal unitPrice = product.getBasePrice().add(variant != null ? variant.getPriceDelta() : BigDecimal.ZERO);
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(input.quantity()));
            subtotal = subtotal.add(lineTotal);

            orderItems.add(OrderItem.builder()
                    .product(product)
                    .variantId(variant != null ? variant.getId() : null)
                    .productName(product.getName())
                    .variantLabel(variant != null ? variant.getSizeLabel() + " · " + variant.getPlanterOption() : "Standard")
                    .imageUrl(product.getPrimaryImageUrl())
                    .unitPrice(unitPrice)
                    .quantity(input.quantity())
                    .lineTotal(lineTotal)
                    .build());
        }

        CouponService.PricingResult pricing = couponService.calculatePricing(subtotal, couponCode, deliveryMethod, false);
        BigDecimal shippingWithWrap = pricing.shippingAmount().add(ecoWrap ? new BigDecimal("49.00") : BigDecimal.ZERO);

        int maxAllowedPoints = subtotal.multiply(new BigDecimal("0.25")).intValue();
        int redeemedPoints = Math.max(0, Math.min(requestedPoints, Math.min(user.getLeafPoints(), maxAllowedPoints)));
        BigDecimal pointsDiscount = BigDecimal.valueOf(redeemedPoints);
        BigDecimal finalTotal = pricing.subtotal()
                .subtract(pricing.discountAmount())
                .subtract(pointsDiscount)
                .max(BigDecimal.ZERO)
                .add(shippingWithWrap);

        String fullAddress = address.getLine1()
                + (address.getLine2() != null && !address.getLine2().isBlank() ? ", " + address.getLine2() : "")
                + ", " + address.getCity() + ", " + address.getState() + " - " + address.getPincode();

        Order order = Order.builder()
                .orderNumber(generateOrderNumber())
                .user(user)
                .paymentMethod(paymentMethod)
                .deliveryMethod(deliveryMethod)
                .subtotal(pricing.subtotal())
                .discountAmount(pricing.discountAmount())
                .shippingAmount(shippingWithWrap)
                .totalAmount(finalTotal)
                .couponCode(pricing.appliedCoupon() != null ? pricing.appliedCoupon().getCode() : null)
                .shippingName(address.getRecipientName())
                .shippingPhone(address.getPhone())
                .shippingAddress(fullAddress)
                .shippingPincode(address.getPincode())
                .giftNote(giftNote != null && !giftNote.isBlank() ? giftNote.trim() : null)
                .ecoWrap(ecoWrap)
                .pointsRedeemed(redeemedPoints)
                .pointsDiscount(pointsDiscount)
                .build();

        for (OrderItem oi : orderItems) {
            oi.setOrder(order);
        }
        order.setItems(orderItems);
        return order;
    }

    private String generateOrderNumber() {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String randomPart = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "VL-" + datePart + "-" + randomPart;
    }

    public OrderDto toDto(Order order) {
        List<OrderItemDto> items = order.getItems().stream()
                .map(i -> new OrderItemDto(
                        i.getId(),
                        i.getProduct().getId(),
                        i.getProductName(),
                        i.getVariantLabel(),
                        i.getImageUrl(),
                        i.getUnitPrice(),
                        i.getQuantity(),
                        i.getLineTotal()
                ))
                .toList();

        return new OrderDto(
                order.getId(),
                order.getOrderNumber(),
                order.getUser().getFullName(),
                order.getUser().getEmail(),
                order.getStatus(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getDeliveryMethod(),
                order.getSubtotal(),
                order.getDiscountAmount(),
                order.getShippingAmount(),
                order.getTotalAmount(),
                order.getCouponCode(),
                order.getRazorpayOrderId(),
                order.getRazorpayPaymentId(),
                order.getShippingName(),
                order.getShippingPhone(),
                order.getShippingAddress(),
                order.getShippingPincode(),
                order.getTrackingNotes(),
                order.getGiftNote(),
                order.isEcoWrap(),
                order.getPointsRedeemed(),
                order.getPointsDiscount(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                items
        );
    }
}
