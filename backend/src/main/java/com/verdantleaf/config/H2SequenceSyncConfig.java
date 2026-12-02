package com.verdantleaf.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.List;

@Slf4j
@Order(1)
@Component
@RequiredArgsConstructor
public class H2SequenceSyncConfig implements ApplicationRunner {

    private static final List<String> TABLES_WITH_ID = List.of(
            "users",
            "refresh_tokens",
            "categories",
            "products",
            "product_variants",
            "cart_items",
            "wishlist_items",
            "addresses",
            "coupons",
            "orders",
            "order_items",
            "reviews",
            "subscriptions",
            "stock_alerts",
            "product_questions",
            "loyalty_transactions"
    );

    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        try (Connection conn = dataSource.getConnection()) {
            String productName = conn.getMetaData().getDatabaseProductName();
            if (productName == null || !productName.toLowerCase().contains("h2")) {
                return;
            }
        } catch (Exception ex) {
            log.debug("Skipping H2 identity sync check: {}", ex.getMessage());
            return;
        }

        for (String table : TABLES_WITH_ID) {
            try {
                Long maxId = jdbcTemplate.queryForObject("SELECT COALESCE(MAX(id), 0) FROM " + table, Long.class);
                long nextId = (maxId == null ? 0L : maxId) + 1L;
                jdbcTemplate.execute("ALTER TABLE " + table + " ALTER COLUMN id RESTART WITH " + nextId);
            } catch (Exception ex) {
                log.warn("Could not sync H2 identity for table {}: {}", table, ex.getMessage());
            }
        }
        log.info("Synchronized H2 identity sequences above seeded records.");
    }
}
