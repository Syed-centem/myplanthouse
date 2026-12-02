package com.verdantleaf.repository;

import com.verdantleaf.entity.StockAlert;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StockAlertRepository extends JpaRepository<StockAlert, Long> {
    boolean existsByProductIdAndEmailIgnoreCaseAndNotifiedFalse(Long productId, String email);

    @EntityGraph(attributePaths = {"product"})
    List<StockAlert> findByNotifiedFalseOrderByCreatedAtDesc();

    List<StockAlert> findByProductIdAndNotifiedFalse(Long productId);
}
