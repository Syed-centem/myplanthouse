package com.verdantleaf.controller;

import com.verdantleaf.dto.CommerceDtos.*;
import com.verdantleaf.security.UserPrincipal;
import com.verdantleaf.service.CommerceFeatureService;
import com.verdantleaf.service.LoyaltyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CommerceController {

    private final LoyaltyService loyaltyService;
    private final CommerceFeatureService commerceService;

    @GetMapping("/loyalty")
    public ResponseEntity<LoyaltyWalletDto> getWallet(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(loyaltyService.getWallet(principal.getId()));
    }

    @GetMapping("/subscriptions")
    public ResponseEntity<List<SubscriptionDto>> listSubscriptions(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(commerceService.getUserSubscriptions(principal.getId()));
    }

    @PostMapping("/subscriptions")
    public ResponseEntity<SubscriptionDto> createSubscription(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateSubscriptionRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(commerceService.createSubscription(principal.getId(), req));
    }

    @PatchMapping("/subscriptions/{id}")
    public ResponseEntity<SubscriptionDto> updateSubscription(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody UpdateSubscriptionRequest req
    ) {
        return ResponseEntity.ok(commerceService.updateSubscription(principal.getId(), id, req));
    }

    @PostMapping("/products/{productId}/notify")
    public ResponseEntity<Map<String, String>> notifyBackInStock(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId,
            @Valid @RequestBody StockAlertRequest req
    ) {
        Long userId = principal != null ? principal.getId() : null;
        commerceService.subscribeStockAlert(productId, userId, req);
        return ResponseEntity.ok(Map.of("message", "We'll notify " + req.email() + " as soon as this plant is back in stock."));
    }

    @GetMapping("/products/{productId}/questions")
    public ResponseEntity<List<ProductQuestionDto>> getQuestions(@PathVariable Long productId) {
        return ResponseEntity.ok(commerceService.getProductQuestions(productId));
    }

    @PostMapping("/products/{productId}/questions")
    public ResponseEntity<ProductQuestionDto> askQuestion(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId,
            @Valid @RequestBody CreateQuestionRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(commerceService.askQuestion(principal.getId(), productId, req));
    }
}
