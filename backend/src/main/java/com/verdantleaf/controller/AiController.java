package com.verdantleaf.controller;

import com.verdantleaf.dto.CommerceDtos.AiChatRequest;
import com.verdantleaf.dto.CommerceDtos.AiChatResponse;
import com.verdantleaf.security.UserPrincipal;
import com.verdantleaf.service.AiAssistantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiAssistantService aiAssistantService;

    @PostMapping("/chat")
    public ResponseEntity<AiChatResponse> chat(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AiChatRequest req
    ) {
        Long userId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(aiAssistantService.chat(userId, req));
    }
}
