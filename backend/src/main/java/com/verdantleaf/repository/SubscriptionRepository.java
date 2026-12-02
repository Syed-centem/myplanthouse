package com.verdantleaf.repository;

import com.verdantleaf.entity.Subscription;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    @EntityGraph(attributePaths = {"product", "user"})
    List<Subscription> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"product", "user"})
    List<Subscription> findAllByOrderByCreatedAtDesc();

    Optional<Subscription> findByIdAndUserId(Long id, Long userId);

    long countByStatus(Subscription.SubscriptionStatus status);
}
