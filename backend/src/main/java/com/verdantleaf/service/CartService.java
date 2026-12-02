package com.verdantleaf.service;

import com.verdantleaf.dto.CartWishlistDtos.*;
import com.verdantleaf.entity.CartItem;
import com.verdantleaf.entity.Product;
import com.verdantleaf.entity.ProductVariant;
import com.verdantleaf.entity.User;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.CartItemRepository;
import com.verdantleaf.repository.ProductRepository;
import com.verdantleaf.repository.ProductVariantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CartService {

    public static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("999.00");

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public CartResponse getCart(Long userId) {
        List<CartItem> items = cartItemRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<CartItemDto> dtos = items.stream().map(this::toDto).toList();
        BigDecimal subtotal = dtos.stream()
                .map(CartItemDto::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int totalItems = dtos.stream().mapToInt(CartItemDto::quantity).sum();
        BigDecimal remaining = FREE_SHIPPING_THRESHOLD.subtract(subtotal).max(BigDecimal.ZERO);
        return new CartResponse(dtos, totalItems, subtotal, FREE_SHIPPING_THRESHOLD, remaining);
    }

    @Transactional
    public CartResponse addItem(Long userId, AddToCartRequest req) {
        User user = authService.getActiveUser(userId);
        Product product = productRepository.findByIdAndActiveTrue(req.productId())
                .orElseThrow(() -> ApiException.notFound("Product not found."));

        ProductVariant variant = resolveVariant(product, req.variantId());
        int availableStock = variant != null ? variant.getStockQuantity() : product.getStockQuantity();
        if (availableStock <= 0) {
            throw ApiException.badRequest("This botanical item is currently out of stock.");
        }

        Long variantId = variant != null ? variant.getId() : null;
        CartItem existing = cartItemRepository.findByUserIdAndProductIdAndVariantId(userId, product.getId(), variantId).orElse(null);

        int nextQty = (existing != null ? existing.getQuantity() : 0) + req.quantity();
        if (nextQty > availableStock) {
            throw ApiException.badRequest("Only " + availableStock + " units available in stock.");
        }

        if (existing != null) {
            existing.setQuantity(Math.min(20, nextQty));
            cartItemRepository.save(existing);
        } else {
            cartItemRepository.save(CartItem.builder()
                    .user(user)
                    .product(product)
                    .variant(variant)
                    .quantity(Math.min(20, req.quantity()))
                    .build());
        }
        return getCart(userId);
    }

    @Transactional
    public CartResponse updateItemQuantity(Long userId, Long itemId, UpdateCartItemRequest req) {
        CartItem item = cartItemRepository.findByIdAndUserId(itemId, userId)
                .orElseThrow(() -> ApiException.notFound("Cart item not found."));
        int availableStock = item.getVariant() != null ? item.getVariant().getStockQuantity() : item.getProduct().getStockQuantity();
        if (req.quantity() > availableStock) {
            throw ApiException.badRequest("Only " + availableStock + " units available in stock.");
        }
        item.setQuantity(req.quantity());
        cartItemRepository.save(item);
        return getCart(userId);
    }

    @Transactional
    public CartResponse removeItem(Long userId, Long itemId) {
        CartItem item = cartItemRepository.findByIdAndUserId(itemId, userId)
                .orElseThrow(() -> ApiException.notFound("Cart item not found."));
        cartItemRepository.delete(item);
        return getCart(userId);
    }

    @Transactional
    public CartResponse clearCart(Long userId) {
        cartItemRepository.deleteByUserId(userId);
        return getCart(userId);
    }

    @Transactional
    public CartResponse mergeGuestCart(Long userId, MergeCartRequest req) {
        if (req.items() != null) {
            for (AddToCartRequest guestItem : req.items()) {
                try {
                    addItem(userId, guestItem);
                } catch (ApiException ignored) {
                    // Skip out-of-stock or discontinued guest items gracefully during merge
                }
            }
        }
        return getCart(userId);
    }

    private ProductVariant resolveVariant(Product product, Long variantId) {
        if (variantId != null) {
            return variantRepository.findByIdAndProductId(variantId, product.getId())
                    .orElseThrow(() -> ApiException.badRequest("Selected planter/size variant is invalid."));
        }
        if (product.getVariants() != null && !product.getVariants().isEmpty()) {
            return product.getVariants().get(0);
        }
        return null;
    }

    private CartItemDto toDto(CartItem item) {
        Product p = item.getProduct();
        ProductVariant v = item.getVariant();
        BigDecimal unitPrice = p.getBasePrice().add(v != null ? v.getPriceDelta() : BigDecimal.ZERO);
        String variantLabel = v != null ? v.getSizeLabel() + " · " + v.getPlanterOption() : "Standard";
        int stock = v != null ? v.getStockQuantity() : p.getStockQuantity();
        return new CartItemDto(
                item.getId(),
                p.getId(),
                p.getSlug(),
                p.getName(),
                p.getPrimaryImageUrl(),
                v != null ? v.getId() : null,
                variantLabel,
                unitPrice,
                item.getQuantity(),
                unitPrice.multiply(BigDecimal.valueOf(item.getQuantity())),
                stock
        );
    }
}
