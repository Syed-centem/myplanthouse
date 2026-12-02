package com.verdantleaf.service;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import com.verdantleaf.dto.OrderPaymentDtos.*;
import com.verdantleaf.entity.Order;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.CartItemRepository;
import com.verdantleaf.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final LoyaltyService loyaltyService;

    @Value("${app.razorpay.key-id:}")
    private String keyId;

    @Value("${app.razorpay.key-secret:}")
    private String keySecret;

    @Value("${app.razorpay.webhook-secret:}")
    private String webhookSecret;

    @Transactional
    public RazorpayOrderResponse createRazorpayOrder(Long userId, CreateRazorpayOrderRequest req) {
        Order order = orderService.createPendingRazorpayOrder(userId, req);
        long amountPaise = order.getTotalAmount().multiply(new BigDecimal("100")).longValueExact();

        // Keyless Demo Payment Mode when Razorpay keys are blank/placeholders
        if (isPlaceholder(keyId) || isPlaceholder(keySecret)) {
            String demoOrderId = "demo_order_" + UUID.randomUUID().toString().substring(0, 12);
            order.setRazorpayOrderId(demoOrderId);
            order.setTrackingNotes("Awaiting MyPlantHouse Instant Demo Checkout confirmation.");
            orderRepository.save(order);
            return new RazorpayOrderResponse(
                    order.getOrderNumber(),
                    demoOrderId,
                    amountPaise,
                    "INR",
                    "DEMO_KEY",
                    order.getTotalAmount(),
                    true
            );
        }

        try {
            RazorpayClient client = new RazorpayClient(keyId, keySecret);
            JSONObject options = new JSONObject();
            options.put("amount", amountPaise);
            options.put("currency", "INR");
            options.put("receipt", order.getOrderNumber());
            options.put("payment_capture", 1);

            com.razorpay.Order rzpOrder = client.orders.create(options);
            String razorpayOrderId = rzpOrder.get("id");
            order.setRazorpayOrderId(razorpayOrderId);
            orderRepository.save(order);

            return new RazorpayOrderResponse(
                    order.getOrderNumber(),
                    razorpayOrderId,
                    amountPaise,
                    "INR",
                    keyId,
                    order.getTotalAmount(),
                    false
            );
        } catch (RazorpayException ex) {
            log.error("Razorpay order creation failed: {}", ex.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "RAZORPAY_ERROR", "Unable to initiate Razorpay payment. Please check your Razorpay test keys.");
        }
    }

    @Transactional
    public OrderDto verifyPayment(Long userId, VerifyPaymentRequest req) {
        Order order = orderRepository.findByOrderNumberAndUserId(req.orderNumber(), userId)
                .orElseThrow(() -> ApiException.notFound("Order not found."));

        if (!req.razorpayOrderId().equals(order.getRazorpayOrderId())) {
            throw ApiException.badRequest("Payment order mismatch.");
        }

        boolean isDemoOrder = req.razorpayOrderId().startsWith("demo_order_") && (isPlaceholder(keyId) || isPlaceholder(keySecret));
        if (!isDemoOrder) {
            try {
                JSONObject attributes = new JSONObject();
                attributes.put("razorpay_order_id", req.razorpayOrderId());
                attributes.put("razorpay_payment_id", req.razorpayPaymentId());
                attributes.put("razorpay_signature", req.razorpaySignature());

                boolean isValid = Utils.verifyPaymentSignature(attributes, keySecret);
                if (!isValid) {
                    order.setPaymentStatus(Order.PaymentStatus.FAILED);
                    order.setTrackingNotes("Payment signature verification failed.");
                    orderRepository.save(order);
                    throw ApiException.badRequest("Payment signature verification failed.");
                }
            } catch (RazorpayException ex) {
                throw ApiException.badRequest("Unable to verify payment signature.");
            }
        }

        markOrderPaidAndDeductStock(order, req.razorpayPaymentId(), isDemoOrder);
        cartItemRepository.deleteByUserId(userId);
        return orderService.toDto(order);
    }

    @Transactional
    public void handleWebhook(String payload, String signature) {
        if (signature == null || signature.isBlank() || isPlaceholder(webhookSecret)) {
            throw ApiException.unauthorized("Invalid webhook configuration or missing signature.");
        }

        try {
            boolean valid = Utils.verifyWebhookSignature(payload, signature, webhookSecret);
            if (!valid) {
                throw ApiException.unauthorized("Invalid Razorpay webhook signature.");
            }

            JSONObject eventJson = new JSONObject(payload);
            String event = eventJson.optString("event");
            JSONObject paymentEntity = eventJson
                    .getJSONObject("payload")
                    .getJSONObject("payment")
                    .getJSONObject("entity");

            String razorpayOrderId = paymentEntity.optString("order_id");
            String razorpayPaymentId = paymentEntity.optString("id");
            if (razorpayOrderId == null || razorpayOrderId.isBlank()) {
                return;
            }

            orderRepository.findByRazorpayOrderId(razorpayOrderId).ifPresent(order -> {
                if ("payment.captured".equals(event)) {
                    markOrderPaidAndDeductStock(order, razorpayPaymentId, false);
                } else if ("payment.failed".equals(event)) {
                    if (order.getPaymentStatus() != Order.PaymentStatus.PAID) {
                        order.setPaymentStatus(Order.PaymentStatus.FAILED);
                        order.setTrackingNotes("Razorpay payment failed.");
                        orderRepository.save(order);
                    }
                }
            });
        } catch (RazorpayException ex) {
            throw ApiException.unauthorized("Invalid Razorpay webhook signature.");
        }
    }

    private void markOrderPaidAndDeductStock(Order order, String razorpayPaymentId, boolean isDemo) {
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID && order.isStockDeducted()) {
            return;
        }
        order.setRazorpayPaymentId(razorpayPaymentId);
        order.setPaymentStatus(Order.PaymentStatus.PAID);
        if (order.getStatus() == Order.OrderStatus.PENDING_PAYMENT || order.getStatus() == Order.OrderStatus.PLACED) {
            order.setStatus(Order.OrderStatus.CONFIRMED);
        }
        order.setTrackingNotes((isDemo ? "Demo checkout verified (" : "Payment verified via Razorpay (")
                + razorpayPaymentId + "). Preparing plants for dispatch.");
        orderService.deductStockAndFinalize(order);

        if (order.getPointsRedeemed() > 0) {
            loyaltyService.deductPoints(order.getUser(), order.getPointsRedeemed(),
                    "Redeemed on order " + order.getOrderNumber(), order.getOrderNumber());
        }
        int earnedPoints = Math.max(10, order.getTotalAmount().intValue() / 20);
        loyaltyService.creditPoints(order.getUser(), earnedPoints,
                "Earned from order " + order.getOrderNumber(), order.getOrderNumber());

        orderRepository.save(order);
        orderService.incrementCouponUsage(order.getCouponCode());
    }

    private boolean isPlaceholder(String val) {
        return val == null || val.isBlank() || val.contains("your_");
    }
}
