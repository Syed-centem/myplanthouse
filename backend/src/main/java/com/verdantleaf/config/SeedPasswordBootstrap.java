package com.verdantleaf.config;

import com.verdantleaf.entity.Role;
import com.verdantleaf.entity.User;
import com.verdantleaf.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Order(2)
@Component
@RequiredArgsConstructor
public class SeedPasswordBootstrap implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final com.verdantleaf.service.LoyaltyService loyaltyService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        ensureSeedUser("admin@verdantleaf.com", "MyPlantHouse Curator", "Admin@1234", Role.ROLE_ADMIN);
        ensureSeedUser("aria@verdantleaf.com", "Aria Deshmukh", "PlantLover@123", Role.ROLE_USER);
    }

    private void ensureSeedUser(String email, String fullName, String rawPassword, Role role) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            user = userRepository.save(User.builder()
                    .fullName(fullName)
                    .email(email)
                    .passwordHash(passwordEncoder.encode(rawPassword))
                    .role(role)
                    .deleted(false)
                    .leafPoints(250)
                    .build());
            log.info("Created seed account: {}", email);
        } else if (user.getPasswordHash() == null || user.getPasswordHash().contains("PLACEHOLDER")) {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            user = userRepository.save(user);
            log.info("Initialized BCrypt(12) hash for seed account: {}", email);
        }
        loyaltyService.ensureReferralCode(user);
    }
}
