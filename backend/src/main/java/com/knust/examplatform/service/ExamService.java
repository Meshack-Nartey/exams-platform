package com.knust.examplatform.service;

import com.knust.examplatform.dto.exam.ExamRequest;
import com.knust.examplatform.dto.exam.ExamResponse;
import com.knust.examplatform.exception.BadRequestException;
import com.knust.examplatform.exception.ResourceNotFoundException;
import com.knust.examplatform.model.Exam;
import com.knust.examplatform.model.ExamEnrollment;
import com.knust.examplatform.model.User;
import com.knust.examplatform.repository.ExamEnrollmentRepository;
import com.knust.examplatform.repository.ExamRepository;
import com.knust.examplatform.repository.QuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExamService {

    private final ExamRepository examRepository;
    private final ExamEnrollmentRepository enrollmentRepository;
    private final QuestionRepository questionRepository;

    public List<ExamResponse> getExamsForUser(User user) {
        boolean isAdmin = user.getRole() == User.Role.ADMIN;
        if (isAdmin) {
            return examRepository.findAll().stream()
                    .map(e -> toResponse(e, true))
                    .collect(Collectors.toList());
        }
        // Students only see published exams they are explicitly enrolled in
        return enrollmentRepository.findByStudentIdWithExam(user.getId()).stream()
                .map(ExamEnrollment::getExam)
                .filter(Exam::getIsPublished)
                .map(e -> toResponse(e, false))
                .collect(Collectors.toList());
    }

    public ExamResponse getExamById(Long id) {
        return toResponse(findById(id), false);
    }

    public ExamResponse createExam(ExamRequest request, User admin) {
        String code = StringUtils.hasText(request.getAccessCode()) ? request.getAccessCode().trim() : null;
        Exam exam = Exam.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .durationMinutes(request.getDurationMinutes())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .accessCode(code)
                .createdBy(admin)
                .isPublished(false)
                .build();
        return toResponse(examRepository.save(exam), true);
    }

    public ExamResponse updateExam(Long id, ExamRequest request) {
        Exam exam = findById(id);
        exam.setTitle(request.getTitle());
        exam.setDescription(request.getDescription());
        exam.setDurationMinutes(request.getDurationMinutes());
        exam.setStartTime(request.getStartTime());
        exam.setEndTime(request.getEndTime());
        // Blank string clears the code; null keeps existing
        if (request.getAccessCode() != null) {
            exam.setAccessCode(StringUtils.hasText(request.getAccessCode()) ? request.getAccessCode().trim() : null);
        }
        return toResponse(examRepository.save(exam), true);
    }

    public void deleteExam(Long id) {
        examRepository.delete(findById(id));
    }

    public ExamResponse publishExam(Long id) {
        Exam exam = findById(id);
        exam.setIsPublished(true);
        return toResponse(examRepository.save(exam), true);
    }

    public void enrollStudent(Long examId, User student) {
        Exam exam = findById(examId);
        if (!exam.getIsPublished()) {
            throw new BadRequestException("Exam is not published");
        }
        if (enrollmentRepository.existsByExamIdAndStudentId(examId, student.getId())) {
            throw new BadRequestException("Already enrolled in this exam");
        }
        ExamEnrollment enrollment = ExamEnrollment.builder().exam(exam).student(student).build();
        enrollmentRepository.save(enrollment);
    }

    public Exam findById(Long id) {
        return examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));
    }

    public long countActiveExams() {
        return examRepository.findActiveExams(LocalDateTime.now()).size();
    }

    public long countAllExams() {
        return examRepository.count();
    }

    public ExamResponse toResponse(Exam exam, boolean includeCode) {
        int questionCount = questionRepository.countByExamId(exam.getId());
        long enrolledCount = includeCode ? enrollmentRepository.countByExamId(exam.getId()) : 0;
        return ExamResponse.builder()
                .id(exam.getId())
                .title(exam.getTitle())
                .description(exam.getDescription())
                .durationMinutes(exam.getDurationMinutes())
                .startTime(exam.getStartTime())
                .endTime(exam.getEndTime())
                .isPublished(exam.getIsPublished())
                .createdAt(exam.getCreatedAt())
                .createdById(exam.getCreatedBy() != null ? exam.getCreatedBy().getId() : null)
                .createdByName(exam.getCreatedBy() != null ? exam.getCreatedBy().getFullName() : null)
                .questionCount(questionCount)
                .requiresAccessCode(exam.getAccessCode() != null)
                .accessCode(includeCode ? exam.getAccessCode() : null)
                .enrolledCount(enrolledCount)
                .build();
    }
}
