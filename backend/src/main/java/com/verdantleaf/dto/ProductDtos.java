package com.verdantleaf.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class ProductDtos {
    private ProductDtos() {}

    public record CategoryDto(
            Long id,
            String name,
            String slug,
            String description,
            String imageUrl,
            int displayOrder
    ) {}

    public record VariantDto(
            Long id,
            String sku,
            String sizeLabel,
            String planterOption,
            BigDecimal priceDelta,
            BigDecimal finalPrice,
            int stockQuantity
    ) {}

    public record ProductSummaryDto(
            Long id,
            String name,
            String slug,
            String botanicalName,
            String shortDescription,
            BigDecimal basePrice,
            BigDecimal compareAtPrice,
            int stockQuantity,
            String categoryName,
            String categorySlug,
            String sunlight,
            String watering,
            boolean petFriendly,
            boolean airPurifying,
            String plantSize,
            String careLevel,
            boolean featured,
            boolean bestseller,
            boolean active,
            BigDecimal ratingAvg,
            int reviewCount,
            String primaryImageUrl,
            List<VariantDto> variants
    ) {}

    public record ReviewDto(
            Long id,
            String authorName,
            int rating,
            String title,
            String comment,
            String photoUrl,
            boolean verifiedPurchase,
            Instant createdAt
    ) {}

    public record ProductDetailDto(
            Long id,
            String name,
            String slug,
            String botanicalName,
            String shortDescription,
            String description,
            BigDecimal basePrice,
            BigDecimal compareAtPrice,
            int stockQuantity,
            Long categoryId,
            String categoryName,
            String categorySlug,
            String sunlight,
            String watering,
            boolean petFriendly,
            boolean airPurifying,
            String plantSize,
            String careLevel,
            String humidity,
            String temperatureRange,
            String soilType,
            boolean featured,
            boolean bestseller,
            BigDecimal ratingAvg,
            int reviewCount,
            String primaryImageUrl,
            List<String> galleryUrls,
            List<VariantDto> variants,
            List<ProductSummaryDto> frequentlyBoughtTogether,
            List<ReviewDto> reviews
    ) {}

    public record PincodeCheckResponse(
            String pincode,
            boolean serviceable,
            String estimatedDelivery,
            boolean codAvailable,
            String message
    ) {}

    public record CreateReviewRequest(
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(min = 3, max = 160) String title,
            @NotBlank @Size(min = 10, max = 2000) String comment,
            String photoUrl
    ) {}

    public record AdminVariantRequest(
            Long id,
            @NotBlank String sku,
            @NotBlank String sizeLabel,
            @NotBlank String planterOption,
            @NotNull BigDecimal priceDelta,
            @Min(0) int stockQuantity
    ) {}

    public record AdminProductRequest(
            @NotNull Long categoryId,
            @NotBlank @Size(max = 180) String name,
            @NotBlank @Size(max = 200) String slug,
            @Size(max = 180) String botanicalName,
            @NotBlank @Size(max = 350) String shortDescription,
            @NotBlank String description,
            @NotNull @DecimalMin("1.00") BigDecimal basePrice,
            BigDecimal compareAtPrice,
            @Min(0) int stockQuantity,
            @NotBlank String sunlight,
            @NotBlank String watering,
            boolean petFriendly,
            boolean airPurifying,
            @NotBlank String plantSize,
            @NotBlank String careLevel,
            String humidity,
            String temperatureRange,
            String soilType,
            boolean featured,
            boolean bestseller,
            boolean active,
            @NotBlank String primaryImageUrl,
            List<String> galleryUrls,
            String frequentlyBoughtWithIds,
            @Valid List<AdminVariantRequest> variants
    ) {}
}
