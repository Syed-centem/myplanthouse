package com.verdantleaf.controller;

import com.verdantleaf.dto.CartWishlistDtos.WishlistItemDto;
import com.verdantleaf.security.UserPrincipal;
import com.verdantleaf.service.WishlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
public class WishlistController {

    private final WishlistService wishlistService;

    @GetMapping
    public ResponseEntity<List<WishlistItemDto>> getWishlist(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(wishlistService.getWishlist(principal.getId()));
    }

    @PostMapping("/{productId}")
    public ResponseEntity<List<WishlistItemDto>> add(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId
    ) {
        return ResponseEntity.ok(wishlistService.addToWishlist(principal.getId(), productId));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<List<WishlistItemDto>> remove(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId
    ) {
        return ResponseEntity.ok(wishlistService.removeFromWishlist(principal.getId(), productId));
    }
}
