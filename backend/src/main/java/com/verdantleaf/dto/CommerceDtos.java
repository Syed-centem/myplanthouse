package com.verdantleaf.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class CommerceDtos {
    private CommerceDtos() {}

    // --- AI Concierge ---
    public record AiChatMessage(String role, String content) {}

    public record AiChatRequest(
            @Size(max = 2000) String message,
            List<AiChatMessage> history,
            String imageBase64,
            String symptoms,
            String mode
    ) {}

    public record AiNavPill(String label, String to) {}

    public record AiChatResponse(
            String reply,
            String engine,
            List<ProductDtos.ProductSummaryDto> products,
            List<AiNavPill> navPills,
            List<String> careSteps
    ) {}

    public record AiCopyRequest(
            @NotBlank String name,
            String botanicalName,
            String categoryName,
            String sunlight,
            String careLevel,
            boolean petFriendly
    ) {}

    public record AiCopyResponse(
            String shortDescription,
            String description,
            String humidity,
            String temperatureRange,
            String soilType,
            String engine
    ) {}

    // --- Loyalty & Referrals ---
    public record LoyaltyTransactionDto(
            Long id,
            int pointsDelta,
            String reason,
            String orderNumber,
            Instant createdAt
    ) {}

    public record LoyaltyWalletDto(
            int leafPoints,
            String referralCode,
            List<LoyaltyTransactionDto> transactions
    ) {}

    // --- Subscribe & Save ---
    public record CreateSubscriptionRequest(
            @NotNull Long productId,
            Long variantId,
            Long addressId,
            @Min(1) @Max(10) int quantity,
            @Min(15) @Max(90) int intervalDays
    ) {}

    public record UpdateSubscriptionRequest(
            @NotBlank String action // PAUSE, RESUME, SKIP, CANCEL
    ) {}

    public record SubscriptionDto(
            Long id,
            Long productId,
            String productSlug,
            String productName,
            String primaryImageUrl,
            String customerName,
            int quantity,
            int intervalDays,
            BigDecimal discountedUnitPrice,
            String status,
            LocalDate nextDeliveryDate,
            Instant createdAt
    ) {}

    // --- Stock Alerts & Q&A ---
    public record StockAlertRequest(
            @Email @NotBlank String email
    ) {}

    public record StockAlertDto(
            Long id,
            Long productId,
            String productName,
            String productSlug,
            String email,
            boolean notified,
            Instant createdAt
    ) {}

    public record CreateQuestionRequest(
            @NotBlank @Size(min = 5, max = 1000) String question
    ) {}

    public record AnswerQuestionRequest(
            @NotBlank @Size(min = 3, max = 2000) String answer
    ) {}

    public record ProductQuestionDto(
            Long id,
            Long productId,
            String productName,
            String authorName,
            String question,
            String answer,
            String answeredBy,
            boolean published,
            Instant createdAt,
            Instant answeredAt
    ) {}

    public record AdminRestockRequest(
            @Min(1) @Max(500) int addQuantity
    ) {}

    public record AdminSubscriptionsLoyaltyDto(
            long activeSubscriptions,
            long pausedSubscriptions,
            long totalPointsIssued,
            List<SubscriptionDto> subscriptions,
            List<StockAlertDto> pendingStockAlerts
    ) {}
}
