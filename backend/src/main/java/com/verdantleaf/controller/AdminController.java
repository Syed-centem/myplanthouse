package com.verdantleaf.controller;

import com.verdantleaf.dto.CouponDtos.AdminCouponRequest;
import com.verdantleaf.dto.CouponDtos.CouponDto;
import com.verdantleaf.dto.OrderPaymentDtos.AdminAnalyticsDto;
import com.verdantleaf.dto.OrderPaymentDtos.OrderDto;
import com.verdantleaf.dto.OrderPaymentDtos.UpdateOrderStatusRequest;
import com.verdantleaf.dto.ProductDtos.AdminProductRequest;
import com.verdantleaf.dto.ProductDtos.ProductSummaryDto;
import com.verdantleaf.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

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
}
