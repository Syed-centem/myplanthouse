package com.verdantleaf.repository;

import com.verdantleaf.entity.ProductQuestion;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductQuestionRepository extends JpaRepository<ProductQuestion, Long> {
    List<ProductQuestion> findByProductIdAndPublishedTrueOrderByCreatedAtDesc(Long productId);

    @EntityGraph(attributePaths = {"product"})
    List<ProductQuestion> findAllByOrderByCreatedAtDesc();
}
