package com.knust.examplatform.controller;

import com.knust.examplatform.dto.session.SessionResponse;
import com.knust.examplatform.dto.session.StartSessionRequest;
import com.knust.examplatform.dto.violation.ViolationRequest;
import com.knust.examplatform.model.User;
import com.knust.examplatform.service.SessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessionService;

    @PostMapping("/start")
    public ResponseEntity<SessionResponse> startSession(@Valid @RequestBody StartSessionRequest request,
                                                         @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(sessionService.startSession(request, user));
    }

    @GetMapping("/{sessionId}")
    public ResponseEntity<SessionResponse> getSession(@PathVariable Long sessionId,
                                                       @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(sessionService.getSession(sessionId, user));
    }

    @PostMapping("/{sessionId}/submit")
    public ResponseEntity<SessionResponse> submitSession(@PathVariable Long sessionId,
                                                          @AuthenticationPrincipal User user,
                                                          @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(sessionService.submitSession(sessionId, user, reason));
    }

    @PostMapping("/{sessionId}/violations")
    public ResponseEntity<Map<String, Object>> logViolation(@PathVariable Long sessionId,
                                                             @Valid @RequestBody ViolationRequest request,
                                                             @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(sessionService.logViolation(sessionId, request, user));
    }
}
