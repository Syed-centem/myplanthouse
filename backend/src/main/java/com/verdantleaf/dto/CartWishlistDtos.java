package com.verdantleaf.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public final class CartWishlistDtos {
    private CartWishlistDtos() {}

    public record AddToCartRequest(
            @NotNull Long productId,
            Long variantId,
            @Min(1) @Max(20) int quantity
    ) {}

    public record UpdateCartItemRequest(
            @Min(1) @Max(20) int quantity
    ) {}

    public record MergeCartRequest(
            @Valid List<AddToCartRequest> items
    ) {}

    public record CartItemDto(
            Long id,
            Long productId,
            String productSlug,
            String productName,
            String primaryImageUrl,
            Long variantId,
            String variantLabel,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal,
            int availableStock
    ) {}

    public record CartResponse(
            List<CartItemDto> items,
            int totalItems,
            BigDecimal subtotal,
            BigDecimal freeShippingThreshold,
            BigDecimal remainingForFreeShipping
    ) {}

    public record WishlistItemDto(
            Long id,
            Long productId,
            String slug,
            String name,
            String botanicalName,
            BigDecimal basePrice,
            BigDecimal compareAtPrice,
            String primaryImageUrl,
            String categoryName,
            int stockQuantity
    ) {}
}
