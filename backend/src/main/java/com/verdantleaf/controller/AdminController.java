package com.verdantleaf.controller;

import com.verdantleaf.dto.CommerceDtos.*;
import com.verdantleaf.dto.CouponDtos.AdminCouponRequest;
import com.verdantleaf.dto.CouponDtos.CouponDto;
import com.verdantleaf.dto.OrderPaymentDtos.AdminAnalyticsDto;
import com.verdantleaf.dto.OrderPaymentDtos.OrderDto;
import com.verdantleaf.dto.OrderPaymentDtos.UpdateOrderStatusRequest;
import com.verdantleaf.dto.ProductDtos.AdminProductRequest;
import com.verdantleaf.dto.ProductDtos.ProductSummaryDto;
import com.verdantleaf.security.UserPrincipal;
import com.verdantleaf.service.AdminService;
import com.verdantleaf.service.AiAssistantService;
import com.verdantleaf.service.CommerceFeatureService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final AiAssistantService aiAssistantService;
    private final CommerceFeatureService commerceService;

    @GetMapping("/analytics")
    public ResponseEntity<AdminAnalyticsDto> analytics() {
        return ResponseEntity.ok(adminService.getAnalytics());
    }

    @GetMapping("/products")
    public ResponseEntity<Page<ProductSummaryDto>> listProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listAllProducts(page, size));
    }

    @PostMapping("/products")
    public ResponseEntity<ProductSummaryDto> createProduct(@Valid @RequestBody AdminProductRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createProduct(req));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<ProductSummaryDto> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody AdminProductRequest req
    ) {
        return ResponseEntity.ok(adminService.updateProduct(id, req));
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Map<String, String>> deleteProduct(@PathVariable Long id) {
        adminService.deleteProduct(id);
        return ResponseEntity.ok(Map.of("message", "Product archived."));
    }

    @GetMapping("/orders")
    public ResponseEntity<Page<OrderDto>> listOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listAllOrders(page, size));
    }

    @PatchMapping("/orders/{orderNumber}/status")
    public ResponseEntity<OrderDto> updateOrderStatus(
            @PathVariable String orderNumber,
            @Valid @RequestBody UpdateOrderStatusRequest req
    ) {
        return ResponseEntity.ok(adminService.updateOrderStatus(orderNumber, req));
    }

    @GetMapping("/coupons")
    public ResponseEntity<List<CouponDto>> listCoupons() {
        return ResponseEntity.ok(adminService.listCoupons());
    }

    @PostMapping("/coupons")
    public ResponseEntity<CouponDto> createCoupon(@Valid @RequestBody AdminCouponRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createCoupon(req));
    }

    @PutMapping("/coupons/{id}")
    public ResponseEntity<CouponDto> updateCoupon(
            @PathVariable Long id,
            @Valid @RequestBody AdminCouponRequest req
    ) {
        return ResponseEntity.ok(adminService.updateCoupon(id, req));
    }

    @DeleteMapping("/coupons/{id}")
    public ResponseEntity<Map<String, String>> deleteCoupon(@PathVariable Long id) {
        adminService.deleteCoupon(id);
        return ResponseEntity.ok(Map.of("message", "Coupon deleted."));
    }

    @PostMapping("/ai/generate-copy")
    public ResponseEntity<AiCopyResponse> generateCopy(@Valid @RequestBody AiCopyRequest req) {
        return ResponseEntity.ok(aiAssistantService.generateProductCopy(req));
    }

    @PatchMapping("/products/{id}/restock")
    public ResponseEntity<ProductSummaryDto> restockProduct(
            @PathVariable Long id,
            @Valid @RequestBody AdminRestockRequest req
    ) {
        return ResponseEntity.ok(adminService.restockProduct(id, req.addQuantity()));
    }

    @GetMapping("/subscriptions-loyalty")
    public ResponseEntity<AdminSubscriptionsLoyaltyDto> subscriptionsAndLoyalty() {
        return ResponseEntity.ok(commerceService.adminSubscriptionsAndLoyalty());
    }

    @GetMapping("/questions")
    public ResponseEntity<List<ProductQuestionDto>> listQuestions() {
        return ResponseEntity.ok(commerceService.adminListQuestions());
    }

    @PatchMapping("/questions/{id}/answer")
    public ResponseEntity<ProductQuestionDto> answerQuestion(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AnswerQuestionRequest req
    ) {
        String adminName = principal != null ? principal.getFullName() : "MyPlantHouse Botanist";
        return ResponseEntity.ok(commerceService.adminAnswerQuestion(id, adminName, req));
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Map<String, String>> deleteQuestion(@PathVariable Long id) {
        commerceService.adminDeleteQuestion(id);
        return ResponseEntity.ok(Map.of("message", "Question removed."));
    }
}
