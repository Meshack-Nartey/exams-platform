package com.knust.examplatform.controller;

import com.knust.examplatform.dto.exam.ExamRequest;
import com.knust.examplatform.dto.exam.ExamResponse;
import com.knust.examplatform.dto.question.QuestionResponse;
import com.knust.examplatform.model.User;
import com.knust.examplatform.service.EnrollmentService;
import com.knust.examplatform.service.ExamService;
import com.knust.examplatform.service.QuestionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/exams")
@RequiredArgsConstructor
public class ExamController {

    private final ExamService examService;
    private final QuestionService questionService;
    private final EnrollmentService enrollmentService;

    @GetMapping
    public ResponseEntity<List<ExamResponse>> getExams(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(examService.getExamsForUser(user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ExamResponse> getExam(@PathVariable Long id) {
        return ResponseEntity.ok(examService.getExamById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ExamResponse> createExam(@Valid @RequestBody ExamRequest request,
                                                    @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(examService.createExam(request, user));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ExamResponse> updateExam(@PathVariable Long id,
                                                    @Valid @RequestBody ExamRequest request) {
        return ResponseEntity.ok(examService.updateExam(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteExam(@PathVariable Long id) {
        examService.deleteExam(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ExamResponse> publishExam(@PathVariable Long id) {
        return ResponseEntity.ok(examService.publishExam(id));
    }

    @GetMapping("/{id}/questions")
    public ResponseEntity<List<QuestionResponse>> getQuestions(@PathVariable Long id,
                                                                @AuthenticationPrincipal User user) {
        boolean includeHidden = user.getRole() == User.Role.ADMIN;
        return ResponseEntity.ok(questionService.getQuestionsByExam(id, includeHidden));
    }

    // ── Student self-enrollment ───────────────────────────────────────────────

    @PostMapping("/{id}/enroll")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<Void> enrollSelf(@PathVariable Long id,
                                            @AuthenticationPrincipal User user) {
        examService.enrollStudent(id, user);
        return ResponseEntity.ok().build();
    }

    // ── Enrollment management (admin only) ────────────────────────────────────

    @GetMapping("/{id}/enrollments")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> getEnrollments(@PathVariable Long id) {
        return ResponseEntity.ok(enrollmentService.getEnrollments(id));
    }

    @PostMapping("/{id}/enrollments/bulk")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> bulkEnroll(@PathVariable Long id,
                                                           @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(enrollmentService.bulkEnrollFromCsv(id, file));
    }

    @DeleteMapping("/{id}/enrollments/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> removeEnrollment(@PathVariable Long id,
                                                  @PathVariable Long userId) {
        enrollmentService.removeEnrollment(id, userId);
        return ResponseEntity.noContent().build();
    }
}
