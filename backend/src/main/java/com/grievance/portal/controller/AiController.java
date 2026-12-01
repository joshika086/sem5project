package com.grievance.portal.controller;

import com.grievance.portal.dto.*;
import com.grievance.portal.entity.Role;
import com.grievance.portal.security.UserPrincipal;
import com.grievance.portal.service.AiService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/classify")
    public ResponseEntity<AiClassifyResponse> classify(@Valid @RequestBody AiClassifyRequest req) {
        return ResponseEntity.ok(aiService.classifyComplaint(req));
    }

    @PostMapping("/check-duplicates")
    public ResponseEntity<DuplicateCheckResponse> checkDuplicates(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody DuplicateCheckRequest req) {
        boolean canViewAllIds = principal.getRole() == Role.ADMIN || principal.getRole() == Role.OFFICER;
        return ResponseEntity.ok(aiService.detectDuplicates(principal.getId(), canViewAllIds, req));
    }

    @PostMapping("/chatbot")
    public ResponseEntity<ChatbotResponse> chatbot(@Valid @RequestBody ChatbotRequest req) {
        return ResponseEntity.ok(aiService.chat(req));
    }
}
