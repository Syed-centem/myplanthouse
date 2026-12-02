package com.verdantleaf.service;

import com.verdantleaf.dto.AuthDtos.*;
import com.verdantleaf.entity.RefreshToken;
import com.verdantleaf.entity.Role;
import com.verdantleaf.entity.User;
import com.verdantleaf.exception.ApiException;
import com.verdantleaf.repository.*;
import com.verdantleaf.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final CartItemRepository cartItemRepository;
    private final WishlistItemRepository wishlistItemRepository;
    private final AddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final LoyaltyService loyaltyService;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Lax}")
    private String cookieSameSite;

    public record AuthResult(AuthResponse response, ResponseCookie refreshCookie) {}

    @Transactional
    public AuthResult register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        User user = User.builder()
                .fullName(req.fullName().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(req.password()))
                .phone(req.phone() != null ? req.phone().trim() : null)
                .role(Role.ROLE_USER)
                .deleted(false)
                .leafPoints(100)
                .build();

        user = userRepository.save(user);
        loyaltyService.ensureReferralCode(user);

        if (req.referralCode() != null && !req.referralCode().isBlank()) {
            String refCode = req.referralCode().trim();
            User referrer = userRepository.findByReferralCodeIgnoreCaseAndDeletedFalse(refCode).orElse(null);
            if (referrer != null && !referrer.getId().equals(user.getId())) {
                user.setReferredBy(referrer.getReferralCode());
                loyaltyService.creditPoints(referrer, 150, "Referral reward for inviting " + user.getFullName(), null);
                loyaltyService.creditPoints(user, 100, "Referral welcome bonus via " + referrer.getReferralCode(), null);
            }
        }
        return issueTokens(user);
    }

    @Transactional
    public AuthResult login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, req.password())
        );

        User user = userRepository.findByEmailAndDeletedFalse(email)
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        return issueTokens(user);
    }

    @Transactional
    public AuthResult refresh(String refreshTokenValue) {
        if (refreshTokenValue == null || refreshTokenValue.isBlank()) {
            throw ApiException.unauthorized("Refresh token is missing.");
        }

        RefreshToken stored = refreshTokenRepository.findByTokenAndRevokedFalse(refreshTokenValue)
                .orElseThrow(() -> ApiException.unauthorized("Session expired. Please sign in again."));

        if (stored.getExpiresAt().isBefore(Instant.now())) {
            stored.setRevoked(true);
            refreshTokenRepository.save(stored);
            throw ApiException.unauthorized("Session expired. Please sign in again.");
        }

        User user = stored.getUser();
        if (user.isDeleted()) {
            throw ApiException.unauthorized("Account is no longer active.");
        }

        stored.setRevoked(true);
        refreshTokenRepository.save(stored);
        return issueTokens(user);
    }

    @Transactional
    public ResponseCookie logout(String refreshTokenValue) {
        if (refreshTokenValue != null && !refreshTokenValue.isBlank()) {
            refreshTokenRepository.findByTokenAndRevokedFalse(refreshTokenValue).ifPresent(rt -> {
                rt.setRevoked(true);
                refreshTokenRepository.save(rt);
            });
        }
        return clearRefreshCookie();
    }

    @Transactional(readOnly = true)
    public UserDto getMe(Long userId) {
        User user = getActiveUser(userId);
        return toUserDto(user);
    }

    @Transactional
    public UserDto updateMe(Long userId, UpdateProfileRequest req) {
        User user = getActiveUser(userId);
        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone() != null ? req.phone().trim() : null);
        return toUserDto(userRepository.save(user));
    }

    @Transactional
    public ResponseCookie deleteAccount(Long userId) {
        User user = getActiveUser(userId);
        cartItemRepository.deleteByUserId(userId);
        wishlistItemRepository.deleteByUserId(userId);
        addressRepository.deleteByUserId(userId);
        refreshTokenRepository.revokeAllForUser(user);

        user.setFullName("Deleted Botanical Member");
        user.setEmail("deleted-" + userId + "-" + UUID.randomUUID().toString().substring(0, 8) + "@anonymized.local");
        user.setPhone(null);
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setDeleted(true);
        userRepository.save(user);

        return clearRefreshCookie();
    }

    public User getActiveUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        if (user.isDeleted()) {
            throw ApiException.unauthorized("Account has been deleted.");
        }
        return user;
    }

    private AuthResult issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshValue = UUID.randomUUID() + "." + UUID.randomUUID();
        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(refreshValue)
                .expiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()))
                .revoked(false)
                .build();
        refreshTokenRepository.save(refreshToken);

        ResponseCookie cookie = ResponseCookie.from("refresh_token", refreshValue)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/api/auth")
                .maxAge(jwtService.getRefreshExpirationMs() / 1000)
                .sameSite(cookieSameSite)
                .build();

        return new AuthResult(new AuthResponse(accessToken, toUserDto(user)), cookie);
    }

    private ResponseCookie clearRefreshCookie() {
        return ResponseCookie.from("refresh_token", "")
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/api/auth")
                .maxAge(0)
                .sameSite(cookieSameSite)
                .build();
    }

    public static UserDto toUserDto(User user) {
        return new UserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().name(),
                user.getLeafPoints(),
                user.getReferralCode()
        );
    }
}
