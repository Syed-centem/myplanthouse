package com.verdantleaf.repository;

import com.verdantleaf.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailAndDeletedFalse(String email);
    Optional<User> findByEmail(String email);
    Optional<User> findByReferralCodeIgnoreCaseAndDeletedFalse(String referralCode);
    boolean existsByEmailIgnoreCase(String email);
    long countByDeletedFalse();
}
