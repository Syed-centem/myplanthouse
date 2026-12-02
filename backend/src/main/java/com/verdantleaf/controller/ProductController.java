package com.verdantleaf.controller;

import com.verdantleaf.dto.ProductDtos.*;
import com.verdantleaf.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public ResponseEntity<Page<ProductSummaryDto>> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String sunlight,
            @RequestParam(required = false) String watering,
            @RequestParam(required = false) Boolean petFriendly,
            @RequestParam(required = false) Boolean airPurifying,
            @RequestParam(required = false) String plantSize,
            @RequestParam(required = false) String careLevel,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean bestseller,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(defaultValue = "featured") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(productService.searchProducts(
                q, category, sunlight, watering, petFriendly, airPurifying,
                plantSize, careLevel, minPrice, maxPrice, bestseller, featured, sort, page, size
        ));
    }

    @GetMapping("/pincode-check")
    public ResponseEntity<PincodeCheckResponse> checkPincode(@RequestParam String pincode) {
        return ResponseEntity.ok(productService.checkPincode(pincode));
    }

    @GetMapping("/{slug}")
    public ResponseEntity<ProductDetailDto> getProduct(@PathVariable String slug) {
        return ResponseEntity.ok(productService.getProductBySlug(slug));
    }
}
