package com.verdantleaf.controller;

import com.verdantleaf.dto.OrderPaymentDtos.*;
import com.verdantleaf.security.UserPrincipal;
import com.verdantleaf.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-order")
    public ResponseEntity<RazorpayOrderResponse> createOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateRazorpayOrderRequest req
    ) {
        return ResponseEntity.ok(paymentService.createRazorpayOrder(principal.getId(), req));
    }

    @PostMapping("/verify")
    public ResponseEntity<OrderDto> verifyPayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VerifyPaymentRequest req
    ) {
        return ResponseEntity.ok(paymentService.verifyPayment(principal.getId(), req));
    }

    @PostMapping("/webhook")
    public ResponseEntity<Map<String, String>> handleWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature
    ) {
        paymentService.handleWebhook(payload, signature);
        return ResponseEntity.ok(Map.of("status", "processed"));
    }
}
