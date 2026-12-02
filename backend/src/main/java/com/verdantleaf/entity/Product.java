package com.verdantleaf.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(nullable = false, length = 180)
    private String name;

    @Column(nullable = false, unique = true, length = 200)
    private String slug;

    @Column(name = "botanical_name", length = 180)
    private String botanicalName;

    @Column(name = "short_description", nullable = false, length = 350)
    private String shortDescription;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "base_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    @Column(name = "compare_at_price", precision = 10, scale = 2)
    private BigDecimal compareAtPrice;

    @Column(name = "stock_quantity", nullable = false)
    @Builder.Default
    private int stockQuantity = 0;

    @Version
    @Column(nullable = false)
    private Long version;

    @Column(nullable = false, length = 40)
    @Builder.Default
    private String sunlight = "BRIGHT_INDIRECT";

    @Column(nullable = false, length = 40)
    @Builder.Default
    private String watering = "WEEKLY";

    @Column(name = "pet_friendly", nullable = false)
    @Builder.Default
    private boolean petFriendly = false;

    @Column(name = "air_purifying", nullable = false)
    @Builder.Default
    private boolean airPurifying = false;

    @Column(name = "plant_size", nullable = false, length = 20)
    @Builder.Default
    private String plantSize = "MEDIUM";

    @Column(name = "care_level", nullable = false, length = 30)
    @Builder.Default
    private String careLevel = "BEGINNER";

    @Column(length = 60)
    private String humidity;

    @Column(name = "temperature_range", length = 60)
    private String temperatureRange;

    @Column(name = "soil_type", length = 120)
    private String soilType;

    @Column(nullable = false)
    @Builder.Default
    private boolean featured = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean bestseller = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(name = "rating_avg", nullable = false, precision = 3, scale = 2)
    @Builder.Default
    private BigDecimal ratingAvg = new BigDecimal("4.80");

    @Column(name = "review_count", nullable = false)
    @Builder.Default
    private int reviewCount = 0;

    @Column(name = "primary_image_url", nullable = false, length = 500)
    private String primaryImageUrl;

    @Column(name = "gallery_urls", columnDefinition = "TEXT")
    private String galleryUrls;

    @Column(name = "frequently_bought_with_ids", length = 120)
    private String frequentlyBoughtWithIds;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ProductVariant> variants = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
