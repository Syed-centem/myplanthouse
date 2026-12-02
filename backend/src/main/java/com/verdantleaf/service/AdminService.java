package com.verdantleaf.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.verdantleaf.dto.CouponDtos.AdminCouponRequest;
import com.verdantleaf.dto.CouponDtos.CouponDto;
import com.verdantleaf.dto.OrderPaymentDtos.AdminAnalyticsDto;
import com.verdantleaf.dto.OrderPaymentDtos.OrderDto;
import com.verdantleaf.dto.OrderPaymentDtos.UpdateOrderStatusRequest;
import com.verdantleaf.dto.ProductDtos.AdminProductRequest;
import com.verdantleaf.dto.ProductDtos.AdminVariantRequest;
import com.verdantleaf.dto.ProductDtos.ProductSummaryDto;
import com.verdantleaf.entity.*;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final OrderRepository orderRepository;
    private final CouponRepository couponRepository;
    private final UserRepository userRepository;
    private final ProductService productService;
    private final OrderService orderService;
    private final LoyaltyService loyaltyService;
    private final StockAlertRepository stockAlertRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public AdminAnalyticsDto getAnalytics() {
        BigDecimal totalRevenue = orderRepository.sumPaidRevenue();
        long totalOrders = orderRepository.count();
        long totalProducts = productRepository.count();
        long lowStockCount = productRepository.countByStockQuantityLessThanAndActiveTrue(15);
        long totalCustomers = userRepository.countByDeletedFalse();

        List<Order> allOrders = orderRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (Order.OrderStatus s : Order.OrderStatus.values()) {
            long count = allOrders.stream().filter(o -> o.getStatus() == s).count();
            if (count > 0) {
                byStatus.put(s.name(), count);
            }
        }

        List<OrderDto> recent = allOrders.stream().limit(8).map(orderService::toDto).toList();
        return new AdminAnalyticsDto(totalRevenue, totalOrders, totalProducts, lowStockCount, totalCustomers, byStatus, recent);
    }

    @Transactional(readOnly = true)
    public Page<ProductSummaryDto> listAllProducts(int page, int size) {
        return productRepository.findAll(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id")))
                .map(productService::toSummaryDto);
    }

    @Transactional
    public ProductSummaryDto createProduct(AdminProductRequest req) {
        if (productRepository.existsBySlug(req.slug().trim())) {
            throw ApiException.conflict("A product with slug '" + req.slug() + "' already exists.");
        }
        Category category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> ApiException.badRequest("Category not found."));

        Product product = new Product();
        applyProductFields(product, category, req);
        return productService.toSummaryDto(productRepository.save(product));
    }

    @Transactional
    public ProductSummaryDto updateProduct(Long id, AdminProductRequest req) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        Category category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> ApiException.badRequest("Category not found."));

        if (!product.getSlug().equals(req.slug().trim()) && productRepository.existsBySlug(req.slug().trim())) {
            throw ApiException.conflict("Another product already uses slug '" + req.slug() + "'.");
        }

        applyProductFields(product, category, req);
        return productService.toSummaryDto(productRepository.save(product));
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        product.setActive(false);
        productRepository.save(product);
    }

    @Transactional(readOnly = true)
    public Page<OrderDto> listAllOrders(int page, int size) {
        return orderRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(orderService::toDto);
    }

    @Transactional
    public OrderDto updateOrderStatus(String orderNumber, UpdateOrderStatusRequest req) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> ApiException.notFound("Order not found."));
        order.setStatus(req.status());
        if (req.status() == Order.OrderStatus.DELIVERED && order.getPaymentStatus() != Order.PaymentStatus.PAID) {
            order.setPaymentStatus(Order.PaymentStatus.PAID);
            int earned = Math.max(10, order.getTotalAmount().intValue() / 20);
            loyaltyService.creditPoints(order.getUser(), earned, "Earned on delivery of " + order.getOrderNumber(), order.getOrderNumber());
        }
        if (req.trackingNotes() != null && !req.trackingNotes().isBlank()) {
            order.setTrackingNotes(req.trackingNotes().trim());
        } else {
            order.setTrackingNotes("Order status updated to " + req.status().name().replace('_', ' '));
        }
        return orderService.toDto(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public List<CouponDto> listCoupons() {
        return couponRepository.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
                .map(this::toCouponDto)
                .toList();
    }

    @Transactional
    public CouponDto createCoupon(AdminCouponRequest req) {
        String code = req.code().trim().toUpperCase();
        if (couponRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw ApiException.conflict("Promo code '" + code + "' already exists.");
        }
        Coupon coupon = Coupon.builder()
                .code(code)
                .description(req.description())
                .discountType(req.discountType())
                .discountValue(req.discountValue())
                .minOrderAmount(req.minOrderAmount())
                .maxDiscountAmount(req.maxDiscountAmount())
                .active(req.active())
                .usageLimit(req.usageLimit())
                .expiresAt(req.expiresAt())
                .build();
        return toCouponDto(couponRepository.save(coupon));
    }

    @Transactional
    public CouponDto updateCoupon(Long id, AdminCouponRequest req) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Coupon not found."));
        coupon.setCode(req.code().trim().toUpperCase());
        coupon.setDescription(req.description());
        coupon.setDiscountType(req.discountType());
        coupon.setDiscountValue(req.discountValue());
        coupon.setMinOrderAmount(req.minOrderAmount());
        coupon.setMaxDiscountAmount(req.maxDiscountAmount());
        coupon.setActive(req.active());
        coupon.setUsageLimit(req.usageLimit());
        coupon.setExpiresAt(req.expiresAt());
        return toCouponDto(couponRepository.save(coupon));
    }

    @Transactional
    public void deleteCoupon(Long id) {
        couponRepository.deleteById(id);
    }

    @Transactional
    public ProductSummaryDto restockProduct(Long id, int addQuantity) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        product.setStockQuantity(product.getStockQuantity() + addQuantity);
        if (product.getVariants() != null && !product.getVariants().isEmpty()) {
            ProductVariant first = product.getVariants().get(0);
            first.setStockQuantity(first.getStockQuantity() + addQuantity);
        }
        product = productRepository.save(product);

        List<StockAlert> pending = stockAlertRepository.findByProductIdAndNotifiedFalse(id);
        for (StockAlert alert : pending) {
            alert.setNotified(true);
            stockAlertRepository.save(alert);
        }
        return productService.toSummaryDto(product);
    }

    private void applyProductFields(Product product, Category category, AdminProductRequest req) {
        product.setCategory(category);
        product.setName(req.name().trim());
        product.setSlug(req.slug().trim());
        product.setBotanicalName(req.botanicalName());
        product.setShortDescription(req.shortDescription().trim());
        product.setDescription(req.description().trim());
        product.setBasePrice(req.basePrice());
        product.setCompareAtPrice(req.compareAtPrice());
        product.setStockQuantity(req.stockQuantity());
        product.setSunlight(req.sunlight().toUpperCase());
        product.setWatering(req.watering().toUpperCase());
        product.setPetFriendly(req.petFriendly());
        product.setAirPurifying(req.airPurifying());
        product.setPlantSize(req.plantSize().toUpperCase());
        product.setCareLevel(req.careLevel().toUpperCase());
        product.setHumidity(req.humidity());
        product.setTemperatureRange(req.temperatureRange());
        product.setSoilType(req.soilType());
        product.setFeatured(req.featured());
        product.setBestseller(req.bestseller());
        product.setActive(req.active());
        product.setPrimaryImageUrl(req.primaryImageUrl().trim());
        product.setFrequentlyBoughtWithIds(req.frequentlyBoughtWithIds());

        try {
            List<String> gallery = (req.galleryUrls() == null || req.galleryUrls().isEmpty())
                    ? List.of(req.primaryImageUrl().trim())
                    : req.galleryUrls();
            product.setGalleryUrls(objectMapper.writeValueAsString(gallery));
        } catch (Exception e) {
            product.setGalleryUrls("[]");
        }

        if (req.variants() != null) {
            product.getVariants().clear();
            for (AdminVariantRequest vr : req.variants()) {
                product.getVariants().add(ProductVariant.builder()
                        .product(product)
                        .sku(vr.sku().trim())
                        .sizeLabel(vr.sizeLabel().trim())
                        .planterOption(vr.planterOption().trim())
                        .priceDelta(vr.priceDelta())
                        .stockQuantity(vr.stockQuantity())
                        .build());
            }
        }
    }

    private CouponDto toCouponDto(Coupon c) {
        return new CouponDto(
                c.getId(), c.getCode(), c.getDescription(), c.getDiscountType(),
                c.getDiscountValue(), c.getMinOrderAmount(), c.getMaxDiscountAmount(),
                c.isActive(), c.getUsageLimit(), c.getUsedCount(), c.getExpiresAt()
        );
    }
}
