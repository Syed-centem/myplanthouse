package com.verdantleaf.service;

import com.verdantleaf.dto.ProductDtos.CreateReviewRequest;
import com.verdantleaf.dto.ProductDtos.ReviewDto;
import com.verdantleaf.entity.Product;
import com.verdantleaf.entity.Review;
import com.verdantleaf.entity.User;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.OrderRepository;
import com.verdantleaf.repository.ProductRepository;
import com.verdantleaf.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final AuthService authService;
    private final LoyaltyService loyaltyService;

    @Transactional(readOnly = true)
    public List<ReviewDto> getProductReviews(Long productId) {
        return reviewRepository.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ReviewDto createReview(Long userId, Long productId, CreateReviewRequest req) {
        User user = authService.getActiveUser(userId);
        Product product = productRepository.findByIdAndActiveTrue(productId)
                .orElseThrow(() -> ApiException.notFound("Product not found."));

        if (reviewRepository.existsByProductIdAndUserId(productId, userId)) {
            throw ApiException.conflict("You have already submitted a review for this botanical item.");
        }

        boolean verifiedPurchase = orderRepository.hasUserPurchasedProduct(userId, productId);
        Review review = Review.builder()
                .product(product)
                .user(user)
                .authorName(user.getFullName())
                .rating(req.rating())
                .title(req.title().trim())
                .comment(req.comment().trim())
                .photoUrl(req.photoUrl() != null && !req.photoUrl().isBlank() ? req.photoUrl().trim() : null)
                .verifiedPurchase(verifiedPurchase)
                .build();

        review = reviewRepository.save(review);
        loyaltyService.creditPoints(user, verifiedPurchase ? 50 : 25, "LeafPoints reward for reviewing " + product.getName(), null);

        List<Review> all = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        double avg = all.stream().mapToInt(Review::getRating).average().orElse(req.rating());
        product.setRatingAvg(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
        product.setReviewCount(all.size());
        productRepository.save(product);

        return toDto(review);
    }

    private ReviewDto toDto(Review r) {
        return new ReviewDto(r.getId(), r.getAuthorName(), r.getRating(), r.getTitle(), r.getComment(), r.getPhotoUrl(), r.isVerifiedPurchase(), r.getCreatedAt());
    }
}
