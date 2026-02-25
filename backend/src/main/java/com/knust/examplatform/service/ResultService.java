package com.knust.examplatform.service;

import com.knust.examplatform.exception.ResourceNotFoundException;
import com.knust.examplatform.model.*;
import com.knust.examplatform.repository.*;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ResultService {

    private final ExamSessionRepository sessionRepository;
    private final ExamRepository examRepository;
    private final SessionViolationRepository violationRepository;
    private final SubmissionRepository submissionRepository;

    @Data
    @Builder
    public static class HistoryResponse {
        private Long sessionId;
        private Long examId;
        private String examTitle;
        private String examDescription;
        private Integer durationMinutes;
        private String status;
        private Integer totalScore;
        private LocalDateTime startedAt;
        private LocalDateTime submittedAt;
    }

    @Data
    @Builder
    public static class LeaderboardEntry {
        private int rank;
        private Long studentId;
        private String studentName;
        private String studentNumber;
        private int score;
        private String timeTaken;
        private int submissionCount;
        private long violationCount;
        private List<ViolationDetail> violations;
    }

    @Data
    @Builder
    public static class ViolationDetail {
        private String reason;
        private LocalDateTime occurredAt;
    }

    public List<LeaderboardEntry> getExamLeaderboard(Long examId) {
        examRepository.findById(examId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));

        List<ExamSession> sessions = sessionRepository.findByExamIdOrderByTotalScoreDesc(examId);
        List<LeaderboardEntry> leaderboard = new ArrayList<>();

        for (int i = 0; i < sessions.size(); i++) {
            ExamSession session = sessions.get(i);
            User student = session.getStudent();

            long violationCount = violationRepository.countBySessionId(session.getId());
            List<SessionViolation> violations = violationRepository.findBySessionIdOrderByOccurredAtAsc(session.getId());

            String timeTaken = "-";
            if (session.getStartedAt() != null && session.getSubmittedAt() != null) {
                long minutes = ChronoUnit.MINUTES.between(session.getStartedAt(), session.getSubmittedAt());
                timeTaken = minutes + " min";
            }

            long subCount = submissionRepository.findBySessionId(session.getId()).size();

            List<ViolationDetail> vDetails = violations.stream()
                    .map(v -> ViolationDetail.builder()
                            .reason(v.getReason())
                            .occurredAt(v.getOccurredAt())
                            .build())
                    .toList();

            leaderboard.add(LeaderboardEntry.builder()
                    .rank(i + 1)
                    .studentId(student.getId())
                    .studentName(student.getFullName())
                    .studentNumber(student.getStudentId())
                    .score(session.getTotalScore())
                    .timeTaken(timeTaken)
                    .submissionCount((int) subCount)
                    .violationCount(violationCount)
                    .violations(vDetails)
                    .build());
        }

        return leaderboard;
    }

    public List<HistoryResponse> getMyHistory(User student) {
        return sessionRepository.findByStudentIdWithExam(student.getId()).stream()
                .map(s -> HistoryResponse.builder()
                        .sessionId(s.getId())
                        .examId(s.getExam().getId())
                        .examTitle(s.getExam().getTitle())
                        .examDescription(s.getExam().getDescription())
                        .durationMinutes(s.getExam().getDurationMinutes())
                        .status(s.getStatus().name())
                        .totalScore(s.getTotalScore())
                        .startedAt(s.getStartedAt())
                        .submittedAt(s.getSubmittedAt())
                        .build())
                .toList();
    }
}
