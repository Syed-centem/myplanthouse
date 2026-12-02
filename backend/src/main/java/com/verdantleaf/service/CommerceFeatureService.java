package com.verdantleaf.service;

import com.verdantleaf.dto.CommerceDtos.*;
import com.verdantleaf.entity.*;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CommerceFeatureService {

    private final SubscriptionRepository subscriptionRepository;
    private final StockAlertRepository stockAlertRepository;
    private final ProductQuestionRepository questionRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final LoyaltyTransactionRepository loyaltyRepository;
    private final AuthService authService;

    // --- Subscribe & Save (15% Auto-Replenish Discount) ---
    @Transactional(readOnly = true)
    public List<SubscriptionDto> getUserSubscriptions(Long userId) {
        return subscriptionRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toSubscriptionDto)
                .toList();
    }

    @Transactional
    public SubscriptionDto createSubscription(Long userId, CreateSubscriptionRequest req) {
        User user = authService.getActiveUser(userId);
        Product product = productRepository.findByIdAndActiveTrue(req.productId())
                .orElseThrow(() -> ApiException.notFound("Product not found."));

        ProductVariant variant = null;
        if (req.variantId() != null) {
            variant = variantRepository.findByIdAndProductId(req.variantId(), product.getId())
                    .orElseThrow(() -> ApiException.badRequest("Invalid product variant."));
        } else if (product.getVariants() != null && !product.getVariants().isEmpty()) {
            variant = product.getVariants().get(0);
        }

        BigDecimal base = product.getBasePrice().add(variant != null ? variant.getPriceDelta() : BigDecimal.ZERO);
        BigDecimal discounted = base.multiply(new BigDecimal("0.85")).setScale(2, RoundingMode.HALF_UP);

        Subscription sub = Subscription.builder()
                .user(user)
                .product(product)
                .variantId(variant != null ? variant.getId() : null)
                .addressId(req.addressId())
                .quantity(req.quantity())
                .intervalDays(req.intervalDays())
                .discountedUnitPrice(discounted)
                .status(Subscription.SubscriptionStatus.ACTIVE)
                .nextDeliveryDate(LocalDate.now().plusDays(req.intervalDays()))
                .build();

        return toSubscriptionDto(subscriptionRepository.save(sub));
    }

    @Transactional
    public SubscriptionDto updateSubscription(Long userId, Long id, UpdateSubscriptionRequest req) {
        Subscription sub = subscriptionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Subscription not found."));

        switch (req.action().trim().toUpperCase()) {
            case "PAUSE" -> sub.setStatus(Subscription.SubscriptionStatus.PAUSED);
            case "RESUME" -> sub.setStatus(Subscription.SubscriptionStatus.ACTIVE);
            case "SKIP" -> sub.setNextDeliveryDate(sub.getNextDeliveryDate().plusDays(sub.getIntervalDays()));
            case "CANCEL" -> sub.setStatus(Subscription.SubscriptionStatus.CANCELLED);
            default -> throw ApiException.badRequest("Unsupported subscription action.");
        }
        return toSubscriptionDto(subscriptionRepository.save(sub));
    }

    // --- Back-in-Stock Alerts ---
    @Transactional
    public void subscribeStockAlert(Long productId, Long userId, StockAlertRequest req) {
        Product product = productRepository.findByIdAndActiveTrue(productId)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        String email = req.email().trim().toLowerCase();
        if (!stockAlertRepository.existsByProductIdAndEmailIgnoreCaseAndNotifiedFalse(productId, email)) {
            stockAlertRepository.save(StockAlert.builder()
                    .product(product)
                    .userId(userId)
                    .email(email)
                    .notified(false)
                    .build());
        }
    }

    // --- Product Q&A ---
    @Transactional(readOnly = true)
    public List<ProductQuestionDto> getProductQuestions(Long productId) {
        return questionRepository.findByProductIdAndPublishedTrueOrderByCreatedAtDesc(productId).stream()
                .map(this::toQuestionDto)
                .toList();
    }

    @Transactional
    public ProductQuestionDto askQuestion(Long userId, Long productId, CreateQuestionRequest req) {
        User user = authService.getActiveUser(userId);
        Product product = productRepository.findByIdAndActiveTrue(productId)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        ProductQuestion q = ProductQuestion.builder()
                .product(product)
                .userId(user.getId())
                .authorName(user.getFullName())
                .question(req.question().trim())
                .published(true)
                .build();
        return toQuestionDto(questionRepository.save(q));
    }

    // --- Admin Helpers ---
    @Transactional(readOnly = true)
    public List<ProductQuestionDto> adminListQuestions() {
        return questionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toQuestionDto)
                .toList();
    }

    @Transactional
    public ProductQuestionDto adminAnswerQuestion(Long id, String adminName, AnswerQuestionRequest req) {
        ProductQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Question not found."));
        q.setAnswer(req.answer().trim());
        q.setAnsweredBy(adminName);
        q.setAnsweredAt(Instant.now());
        q.setPublished(true);
        return toQuestionDto(questionRepository.save(q));
    }

    @Transactional
    public void adminDeleteQuestion(Long id) {
        questionRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public AdminSubscriptionsLoyaltyDto adminSubscriptionsAndLoyalty() {
        long active = subscriptionRepository.countByStatus(Subscription.SubscriptionStatus.ACTIVE);
        long paused = subscriptionRepository.countByStatus(Subscription.SubscriptionStatus.PAUSED);
        long totalIssued = loyaltyRepository.findAll().stream()
                .filter(t -> t.getPointsDelta() > 0)
                .mapToLong(LoyaltyTransaction::getPointsDelta)
                .sum();
        List<SubscriptionDto> subs = subscriptionRepository.findAllByOrderByCreatedAtDesc().stream()
                .limit(30)
                .map(this::toSubscriptionDto)
                .toList();
        List<StockAlertDto> alerts = stockAlertRepository.findByNotifiedFalseOrderByCreatedAtDesc().stream()
                .limit(30)
                .map(a -> new StockAlertDto(
                        a.getId(), a.getProduct().getId(), a.getProduct().getName(),
                        a.getProduct().getSlug(), a.getEmail(), a.isNotified(), a.getCreatedAt()
                ))
                .toList();
        return new AdminSubscriptionsLoyaltyDto(active, paused, totalIssued, subs, alerts);
    }

    private SubscriptionDto toSubscriptionDto(Subscription s) {
        return new SubscriptionDto(
                s.getId(),
                s.getProduct().getId(),
                s.getProduct().getSlug(),
                s.getProduct().getName(),
                s.getProduct().getPrimaryImageUrl(),
                s.getUser().getFullName(),
                s.getQuantity(),
                s.getIntervalDays(),
                s.getDiscountedUnitPrice(),
                s.getStatus().name(),
                s.getNextDeliveryDate(),
                s.getCreatedAt()
        );
    }

    private ProductQuestionDto toQuestionDto(ProductQuestion q) {
        return new ProductQuestionDto(
                q.getId(),
                q.getProduct().getId(),
                q.getProduct().getName(),
                q.getAuthorName(),
                q.getQuestion(),
                q.getAnswer(),
                q.getAnsweredBy(),
                q.isPublished(),
                q.getCreatedAt(),
                q.getAnsweredAt()
        );
    }
}
