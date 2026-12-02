package com.verdantleaf.service;

import com.verdantleaf.dto.CommerceDtos.LoyaltyTransactionDto;
import com.verdantleaf.dto.CommerceDtos.LoyaltyWalletDto;
import com.verdantleaf.entity.LoyaltyTransaction;
import com.verdantleaf.entity.User;
import com.verdantleaf.repository.LoyaltyTransactionRepository;
import com.verdantleaf.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LoyaltyService {

    private final UserRepository userRepository;
    private final LoyaltyTransactionRepository loyaltyRepository;

    @Transactional
    public void ensureReferralCode(User user) {
        if (user.getReferralCode() == null || user.getReferralCode().isBlank()) {
            String prefix = user.getFullName().replaceAll("[^A-Za-z]", "").toUpperCase();
            if (prefix.length() > 4) prefix = prefix.substring(0, 4);
            if (prefix.isEmpty()) prefix = "LEAF";
            user.setReferralCode("LEAF-" + prefix + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
            userRepository.save(user);
        }
    }

    @Transactional
    public void creditPoints(User user, int points, String reason, String orderNumber) {
        if (points <= 0) return;
        user.setLeafPoints(user.getLeafPoints() + points);
        userRepository.save(user);
        loyaltyRepository.save(LoyaltyTransaction.builder()
                .user(user)
                .pointsDelta(points)
                .reason(reason)
                .orderNumber(orderNumber)
                .build());
    }

    @Transactional
    public void deductPoints(User user, int points, String reason, String orderNumber) {
        if (points <= 0) return;
        user.setLeafPoints(Math.max(0, user.getLeafPoints() - points));
        userRepository.save(user);
        loyaltyRepository.save(LoyaltyTransaction.builder()
                .user(user)
                .pointsDelta(-points)
                .reason(reason)
                .orderNumber(orderNumber)
                .build());
    }

    @Transactional(readOnly = true)
    public LoyaltyWalletDto getWallet(Long userId) {
        User user = userRepository.findById(userId).orElseThrow();
        List<LoyaltyTransactionDto> txs = loyaltyRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(t -> new LoyaltyTransactionDto(t.getId(), t.getPointsDelta(), t.getReason(), t.getOrderNumber(), t.getCreatedAt()))
                .toList();
        return new LoyaltyWalletDto(user.getLeafPoints(), user.getReferralCode(), txs);
    }
}
