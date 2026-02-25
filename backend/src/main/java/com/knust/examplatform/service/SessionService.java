package com.knust.examplatform.service;

import com.knust.examplatform.dto.question.QuestionResponse;
import com.knust.examplatform.dto.session.SessionResponse;
import com.knust.examplatform.dto.session.StartSessionRequest;
import com.knust.examplatform.dto.violation.ViolationRequest;
import com.knust.examplatform.exception.BadRequestException;
import com.knust.examplatform.exception.ResourceNotFoundException;
import com.knust.examplatform.model.*;
import com.knust.examplatform.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SessionService {

    private final ExamSessionRepository sessionRepository;
    private final ExamRepository examRepository;
    private final ExamEnrollmentRepository enrollmentRepository;
    private final QuestionRepository questionRepository;
    private final QuestionService questionService;
    private final SessionViolationRepository violationRepository;
    private final SubmissionRepository submissionRepository;

    @Transactional
    public SessionResponse startSession(StartSessionRequest request, User student) {
        Exam exam = examRepository.findById(request.getExamId())
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));

        if (!exam.getIsPublished()) {
            throw new BadRequestException("Exam is not published");
        }

        // Validate access code if exam requires one
        if (exam.getAccessCode() != null) {
            String provided = request.getAccessCode() != null ? request.getAccessCode().trim() : "";
            if (!exam.getAccessCode().equals(provided)) {
                throw new BadRequestException("Invalid exam access code");
            }
        }

        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(exam.getEndTime())) {
            throw new BadRequestException("Exam has ended");
        }

        // Check enrollment — students must be pre-enrolled by admin
        if (!enrollmentRepository.existsByExamIdAndStudentId(exam.getId(), student.getId())) {
            throw new BadRequestException("You are not enrolled in this exam");
        }

        // Check if session already exists
        return sessionRepository.findByExamIdAndStudentId(exam.getId(), student.getId())
                .map(existing -> toResponse(existing))
                .orElseGet(() -> {
                    ExamSession session = ExamSession.builder()
                            .exam(exam)
                            .student(student)
                            .status(ExamSession.SessionStatus.IN_PROGRESS)
                            .build();
                    session = sessionRepository.save(session);
                    return toResponse(session);
                });
    }

    public SessionResponse getSession(Long sessionId, User student) {
        ExamSession session = findSession(sessionId);
        if (!session.getStudent().getId().equals(student.getId())) {
            throw new BadRequestException("Session does not belong to this student");
        }
        return toResponse(session);
    }

    @Transactional
    public SessionResponse submitSession(Long sessionId, User student, String reason) {
        ExamSession session = findSession(sessionId);
        if (!session.getStudent().getId().equals(student.getId())) {
            throw new BadRequestException("Session does not belong to this student");
        }

        if (session.getStatus() != ExamSession.SessionStatus.IN_PROGRESS) {
            throw new BadRequestException("Session is not in progress");
        }

        ExamSession.SessionStatus newStatus = (reason != null && reason.contains("AUTO"))
                ? ExamSession.SessionStatus.AUTO_SUBMITTED
                : ExamSession.SessionStatus.SUBMITTED;

        session.setStatus(newStatus);
        session.setSubmittedAt(LocalDateTime.now());

        // Calculate total score from best submissions per question
        List<Question> questions = questionRepository.findByExamIdOrderByOrderIndexAsc(session.getExam().getId());
        int totalScore = 0;
        for (Question q : questions) {
            var best = submissionRepository.findTopBySessionIdAndQuestionIdOrderByScoreDesc(session.getId(), q.getId());
            if (best.isPresent()) {
                totalScore += best.get().getScore();
            }
        }
        session.setTotalScore(totalScore);

        return toResponse(sessionRepository.save(session));
    }

    @Transactional
    public Map<String, Object> logViolation(Long sessionId, ViolationRequest request, User student) {
        ExamSession session = findSession(sessionId);

        SessionViolation violation = SessionViolation.builder()
                .session(session)
                .reason(request.getReason())
                .violationCount(request.getCount())
                .build();
        violationRepository.save(violation);

        long totalViolations = violationRepository.countBySessionId(sessionId);

        if (totalViolations >= 3 && session.getStatus() == ExamSession.SessionStatus.IN_PROGRESS) {
            session.setStatus(ExamSession.SessionStatus.AUTO_SUBMITTED);
            session.setSubmittedAt(LocalDateTime.now());
            sessionRepository.save(session);
        }

        return Map.of("totalViolations", totalViolations);
    }

    public ExamSession findSession(Long sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + sessionId));
    }

    private SessionResponse toResponse(ExamSession session) {
        List<QuestionResponse> questions = questionRepository
                .findByExamIdOrderByOrderIndexAsc(session.getExam().getId())
                .stream()
                .map(q -> questionService.toResponse(q, false))
                .collect(Collectors.toList());

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime endTime = session.getExam().getEndTime();
        long secondsRemaining = Math.max(0, ChronoUnit.SECONDS.between(now, endTime));

        return SessionResponse.builder()
                .id(session.getId())
                .examId(session.getExam().getId())
                .examTitle(session.getExam().getTitle())
                .startedAt(session.getStartedAt())
                .examEndTime(endTime)
                .status(session.getStatus())
                .totalScore(session.getTotalScore())
                .timeRemainingSeconds(secondsRemaining)
                .questions(questions)
                .build();
    }
}
