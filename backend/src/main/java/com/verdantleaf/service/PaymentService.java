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

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;

    @Value("${app.razorpay.key-id}")
    private String keyId;

    @Value("${app.razorpay.key-secret}")
    private String keySecret;

    @Value("${app.razorpay.webhook-secret}")
    private String webhookSecret;

    @Transactional
    public RazorpayOrderResponse createRazorpayOrder(Long userId, CreateRazorpayOrderRequest req) {
        if (isPlaceholder(keyId) || isPlaceholder(keySecret)) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "RAZORPAY_NOT_CONFIGURED",
                    "Razorpay Test Keys are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env or choose Cash on Delivery.");
        }

        Order order = orderService.createPendingRazorpayOrder(userId, req);
        long amountPaise = order.getTotalAmount().multiply(new BigDecimal("100")).longValueExact();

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
                    order.getTotalAmount()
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
            throw ApiException.badRequest("Razorpay order mismatch.");
        }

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

        markOrderPaidAndDeductStock(order, req.razorpayPaymentId());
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
                    markOrderPaidAndDeductStock(order, razorpayPaymentId);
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

    private void markOrderPaidAndDeductStock(Order order, String razorpayPaymentId) {
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID && order.isStockDeducted()) {
            return;
        }
        order.setRazorpayPaymentId(razorpayPaymentId);
        order.setPaymentStatus(Order.PaymentStatus.PAID);
        if (order.getStatus() == Order.OrderStatus.PENDING_PAYMENT || order.getStatus() == Order.OrderStatus.PLACED) {
            order.setStatus(Order.OrderStatus.CONFIRMED);
        }
        order.setTrackingNotes("Payment verified via Razorpay (" + razorpayPaymentId + "). Preparing plants for dispatch.");
        orderService.deductStockAndFinalize(order);
        orderRepository.save(order);
        orderService.incrementCouponUsage(order.getCouponCode());
    }

    private boolean isPlaceholder(String val) {
        return val == null || val.isBlank() || val.contains("your_");
    }
}
