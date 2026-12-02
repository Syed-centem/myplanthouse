package com.verdantleaf.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.verdantleaf.dto.ProductDtos.*;
import com.verdantleaf.entity.Category;
import com.verdantleaf.entity.Product;
import com.verdantleaf.entity.ProductVariant;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.CategoryRepository;
import com.verdantleaf.repository.ProductRepository;
import com.verdantleaf.repository.ReviewRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ProductService {

    private static final Pattern PINCODE_PATTERN = Pattern.compile("^[1-9][0-9]{5}$");

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ReviewRepository reviewRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<CategoryDto> getAllCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getImageUrl(), c.getDisplayOrder()))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<ProductSummaryDto> searchProducts(
            String q,
            String category,
            String sunlight,
            String watering,
            Boolean petFriendly,
            Boolean airPurifying,
            String plantSize,
            String careLevel,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean bestseller,
            Boolean featured,
            String sort,
            int page,
            int size
    ) {
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("botanicalName")), pattern),
                        cb.like(cb.lower(root.get("shortDescription")), pattern)
                ));
            }
            if (category != null && !category.isBlank()) {
                Join<Product, Category> catJoin = root.join("category");
                predicates.add(cb.equal(catJoin.get("slug"), category.trim()));
            }
            if (sunlight != null && !sunlight.isBlank()) {
                predicates.add(cb.equal(root.get("sunlight"), sunlight.trim().toUpperCase()));
            }
            if (watering != null && !watering.isBlank()) {
                predicates.add(cb.equal(root.get("watering"), watering.trim().toUpperCase()));
            }
            if (petFriendly != null) {
                predicates.add(cb.equal(root.get("petFriendly"), petFriendly));
            }
            if (airPurifying != null) {
                predicates.add(cb.equal(root.get("airPurifying"), airPurifying));
            }
            if (plantSize != null && !plantSize.isBlank()) {
                predicates.add(cb.equal(root.get("plantSize"), plantSize.trim().toUpperCase()));
            }
            if (careLevel != null && !careLevel.isBlank()) {
                predicates.add(cb.equal(root.get("careLevel"), careLevel.trim().toUpperCase()));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("basePrice"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("basePrice"), maxPrice));
            }
            if (bestseller != null && bestseller) {
                predicates.add(cb.isTrue(root.get("bestseller")));
            }
            if (featured != null && featured) {
                predicates.add(cb.isTrue(root.get("featured")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sorting = switch (sort == null ? "featured" : sort) {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "basePrice");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "basePrice");
            case "rating" -> Sort.by(Sort.Direction.DESC, "ratingAvg");
            case "newest" -> Sort.by(Sort.Direction.DESC, "createdAt");
            default -> Sort.by(Sort.Direction.DESC, "bestseller").and(Sort.by(Sort.Direction.DESC, "featured")).and(Sort.by(Sort.Direction.ASC, "id"));
        };

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(48, Math.max(1, size)), sorting);
        return productRepository.findAll(spec, pageable).map(this::toSummaryDto);
    }

    @Transactional(readOnly = true)
    public ProductDetailDto getProductBySlug(String slug) {
        Product product = productRepository.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> ApiException.notFound("Botanical item not found."));

        List<ProductSummaryDto> bundle = new ArrayList<>();
        if (product.getFrequentlyBoughtWithIds() != null && !product.getFrequentlyBoughtWithIds().isBlank()) {
            List<Long> ids = Arrays.stream(product.getFrequentlyBoughtWithIds().split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .map(Long::parseLong)
                    .toList();
            if (!ids.isEmpty()) {
                bundle = productRepository.findByIdInAndActiveTrue(ids).stream()
                        .map(this::toSummaryDto)
                        .toList();
            }
        }

        List<ReviewDto> reviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(product.getId()).stream()
                .map(r -> new ReviewDto(r.getId(), r.getAuthorName(), r.getRating(), r.getTitle(), r.getComment(), r.getPhotoUrl(), r.isVerifiedPurchase(), r.getCreatedAt()))
                .toList();

        return new ProductDetailDto(
                product.getId(),
                product.getName(),
                product.getSlug(),
                product.getBotanicalName(),
                product.getShortDescription(),
                product.getDescription(),
                product.getBasePrice(),
                product.getCompareAtPrice(),
                product.getStockQuantity(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.getCategory().getSlug(),
                product.getSunlight(),
                product.getWatering(),
                product.isPetFriendly(),
                product.isAirPurifying(),
                product.getPlantSize(),
                product.getCareLevel(),
                product.getHumidity(),
                product.getTemperatureRange(),
                product.getSoilType(),
                product.isFeatured(),
                product.isBestseller(),
                product.getRatingAvg(),
                product.getReviewCount(),
                product.getPrimaryImageUrl(),
                parseGallery(product.getGalleryUrls(), product.getPrimaryImageUrl()),
                toVariantDtos(product),
                bundle,
                reviews
        );
    }

    public PincodeCheckResponse checkPincode(String pincode) {
        if (pincode == null || !PINCODE_PATTERN.matcher(pincode.trim()).matches()) {
            throw ApiException.badRequest("Please enter a valid 6-digit pincode.");
        }
        String code = pincode.trim();
        char first = code.charAt(0);
        boolean metro = first == '1' || first == '4' || first == '5' || first == '6';
        String eta = metro ? "2–3 business days (Breathable Eco-Crate)" : "4–5 business days (Insulated Live-Plant Transit)";
        boolean cod = first != '7' && first != '8';
        return new PincodeCheckResponse(
                code,
                true,
                eta,
                cod,
                "Serviceable with MyPlantHouse Live-Arrival Guarantee"
        );
    }

    public ProductSummaryDto toSummaryDto(Product product) {
        return new ProductSummaryDto(
                product.getId(),
                product.getName(),
                product.getSlug(),
                product.getBotanicalName(),
                product.getShortDescription(),
                product.getBasePrice(),
                product.getCompareAtPrice(),
                product.getStockQuantity(),
                product.getCategory().getName(),
                product.getCategory().getSlug(),
                product.getSunlight(),
                product.getWatering(),
                product.isPetFriendly(),
                product.isAirPurifying(),
                product.getPlantSize(),
                product.getCareLevel(),
                product.isFeatured(),
                product.isBestseller(),
                product.isActive(),
                product.getRatingAvg(),
                product.getReviewCount(),
                product.getPrimaryImageUrl(),
                toVariantDtos(product)
        );
    }

    private List<VariantDto> toVariantDtos(Product product) {
        if (product.getVariants() == null) return List.of();
        return product.getVariants().stream()
                .map(v -> toVariantDto(product, v))
                .toList();
    }

    private VariantDto toVariantDto(Product product, ProductVariant v) {
        return new VariantDto(
                v.getId(),
                v.getSku(),
                v.getSizeLabel(),
                v.getPlanterOption(),
                v.getPriceDelta(),
                product.getBasePrice().add(v.getPriceDelta()),
                v.getStockQuantity()
        );
    }

    private List<String> parseGallery(String raw, String primary) {
        if (raw == null || raw.isBlank()) {
            return List.of(primary);
        }
        try {
            List<String> parsed = objectMapper.readValue(raw, new TypeReference<>() {});
            return parsed.isEmpty() ? List.of(primary) : parsed;
        } catch (Exception e) {
            return List.of(primary);
        }
    }
}
