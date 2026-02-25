package com.knust.examplatform.controller;

import com.knust.examplatform.dto.submission.SubmissionRequest;
import com.knust.examplatform.dto.submission.SubmissionResponse;
import com.knust.examplatform.model.User;
import com.knust.examplatform.service.SubmissionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/submissions")
@RequiredArgsConstructor
public class SubmissionController {

    private final SubmissionService submissionService;

    @PostMapping
    public ResponseEntity<SubmissionResponse> submitCode(@Valid @RequestBody SubmissionRequest request,
                                                          @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(submissionService.submitCode(request, user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SubmissionResponse> getSubmission(@PathVariable Long id,
                                                             @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(submissionService.getSubmission(id, user));
    }

    @GetMapping("/session/{sessionId}")
    public ResponseEntity<List<SubmissionResponse>> getSessionSubmissions(@PathVariable Long sessionId) {
        return ResponseEntity.ok(submissionService.getSessionSubmissions(sessionId));
    }

    @GetMapping("/question/{questionId}/best")
    public ResponseEntity<SubmissionResponse> getBestSubmission(@PathVariable Long questionId,
                                                                 @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(submissionService.getBestSubmission(questionId, user));
    }
}
