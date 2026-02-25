package com.knust.examplatform.controller;

import com.knust.examplatform.model.User;
import com.knust.examplatform.service.ResultService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/results")
@RequiredArgsConstructor
public class ResultController {

    private final ResultService resultService;

    @GetMapping("/exam/{examId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<ResultService.LeaderboardEntry>> getLeaderboard(@PathVariable Long examId) {
        return ResponseEntity.ok(resultService.getExamLeaderboard(examId));
    }

    @GetMapping("/me")
    public ResponseEntity<List<ResultService.HistoryResponse>> getMyHistory(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(resultService.getMyHistory(user));
    }
}
