package com.verdantleaf.controller;

import com.verdantleaf.dto.OrderPaymentDtos.*;
import com.verdantleaf.security.UserPrincipal;
import com.verdantleaf.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<List<OrderDto>> listMyOrders(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(orderService.getUserOrders(principal.getId()));
    }

    @GetMapping("/{orderNumber}")
    public ResponseEntity<OrderDto> getOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String orderNumber
    ) {
        return ResponseEntity.ok(orderService.getUserOrder(principal.getId(), orderNumber));
    }

    @PostMapping
    public ResponseEntity<OrderDto> placeCodOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateOrderRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createCodOrder(principal.getId(), req));
    }

    @PostMapping("/{orderNumber}/cancel")
    public ResponseEntity<OrderDto> cancelOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String orderNumber,
            @RequestBody(required = false) CancelReturnRequest req
    ) {
        return ResponseEntity.ok(orderService.cancelOrder(principal.getId(), orderNumber, req));
    }

    @PostMapping("/{orderNumber}/return")
    public ResponseEntity<OrderDto> returnOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String orderNumber,
            @RequestBody(required = false) CancelReturnRequest req
    ) {
        return ResponseEntity.ok(orderService.requestReturn(principal.getId(), orderNumber, req));
    }
}
