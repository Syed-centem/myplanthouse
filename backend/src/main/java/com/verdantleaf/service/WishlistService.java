package com.verdantleaf.service;

import com.verdantleaf.dto.CartWishlistDtos.WishlistItemDto;
import com.verdantleaf.entity.Product;
import com.verdantleaf.entity.User;
import com.verdantleaf.entity.WishlistItem;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.ProductRepository;
import com.verdantleaf.repository.WishlistItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WishlistService {

    private final WishlistItemRepository wishlistItemRepository;
    private final ProductRepository productRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public List<WishlistItemDto> getWishlist(Long userId) {
        return wishlistItemRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public List<WishlistItemDto> addToWishlist(Long userId, Long productId) {
        if (!wishlistItemRepository.existsByUserIdAndProductId(userId, productId)) {
            User user = authService.getActiveUser(userId);
            Product product = productRepository.findByIdAndActiveTrue(productId)
                    .orElseThrow(() -> ApiException.notFound("Product not found."));
            wishlistItemRepository.save(WishlistItem.builder()
                    .user(user)
                    .product(product)
                    .build());
        }
        return getWishlist(userId);
    }

    @Transactional
    public List<WishlistItemDto> removeFromWishlist(Long userId, Long productId) {
        wishlistItemRepository.deleteByUserIdAndProductId(userId, productId);
        return getWishlist(userId);
    }

    private WishlistItemDto toDto(WishlistItem w) {
        Product p = w.getProduct();
        return new WishlistItemDto(
                w.getId(),
                p.getId(),
                p.getSlug(),
                p.getName(),
                p.getBotanicalName(),
                p.getBasePrice(),
                p.getCompareAtPrice(),
                p.getPrimaryImageUrl(),
                p.getCategory().getName(),
                p.getStockQuantity()
        );
    }
}
