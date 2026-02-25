package com.knust.examplatform.service;

import com.knust.examplatform.dto.question.QuestionRequest;
import com.knust.examplatform.dto.question.QuestionResponse;
import com.knust.examplatform.exception.ResourceNotFoundException;
import com.knust.examplatform.model.Exam;
import com.knust.examplatform.model.Question;
import com.knust.examplatform.model.TestCase;
import com.knust.examplatform.repository.ExamRepository;
import com.knust.examplatform.repository.QuestionRepository;
import com.knust.examplatform.repository.TestCaseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final TestCaseRepository testCaseRepository;
    private final ExamRepository examRepository;

    public List<QuestionResponse> getQuestionsByExam(Long examId, boolean includeHidden) {
        return questionRepository.findByExamIdOrderByOrderIndexAsc(examId)
                .stream().map(q -> toResponse(q, includeHidden)).collect(Collectors.toList());
    }

    @Transactional
    public QuestionResponse createQuestion(QuestionRequest request) {
        Exam exam = examRepository.findById(request.getExamId())
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));

        int nextOrder = questionRepository.countByExamId(request.getExamId()) + 1;

        Question question = Question.builder()
                .exam(exam)
                .title(request.getTitle())
                .description(request.getDescription())
                .constraints(request.getConstraints())
                .sampleInput(request.getSampleInput())
                .sampleOutput(request.getSampleOutput())
                .difficulty(request.getDifficulty())
                .points(request.getPoints())
                .orderIndex(request.getOrderIndex() != null ? request.getOrderIndex() : nextOrder)
                .timeLimitMs(request.getTimeLimitMs() != null ? request.getTimeLimitMs() : 2000)
                .memoryLimitMb(request.getMemoryLimitMb() != null ? request.getMemoryLimitMb() : 256)
                .build();
        question = questionRepository.save(question);

        if (request.getTestCases() != null) {
            final Question savedQuestion = question;
            List<TestCase> testCases = request.getTestCases().stream().map(tc ->
                    TestCase.builder()
                            .question(savedQuestion)
                            .input(tc.getInput())
                            .expectedOutput(tc.getExpectedOutput())
                            .isHidden(tc.getIsHidden() != null ? tc.getIsHidden() : false)
                            .points(tc.getPoints() != null ? tc.getPoints() : 0)
                            .build()
            ).collect(Collectors.toList());
            testCaseRepository.saveAll(testCases);
        }

        return toResponse(questionRepository.findById(question.getId()).get(), true);
    }

    @Transactional
    public QuestionResponse updateQuestion(Long id, QuestionRequest request) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));

        question.setTitle(request.getTitle());
        question.setDescription(request.getDescription());
        question.setConstraints(request.getConstraints());
        question.setSampleInput(request.getSampleInput());
        question.setSampleOutput(request.getSampleOutput());
        question.setDifficulty(request.getDifficulty());
        question.setPoints(request.getPoints());
        if (request.getTimeLimitMs() != null) question.setTimeLimitMs(request.getTimeLimitMs());
        if (request.getMemoryLimitMb() != null) question.setMemoryLimitMb(request.getMemoryLimitMb());

        question = questionRepository.save(question);
        return toResponse(question, true);
    }

    public void deleteQuestion(Long id) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        questionRepository.delete(question);
    }

    public QuestionResponse addTestCase(Long questionId, QuestionRequest.TestCaseRequest request) {
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        TestCase tc = TestCase.builder()
                .question(question)
                .input(request.getInput())
                .expectedOutput(request.getExpectedOutput())
                .isHidden(request.getIsHidden() != null ? request.getIsHidden() : false)
                .points(request.getPoints() != null ? request.getPoints() : 0)
                .build();
        testCaseRepository.save(tc);
        return toResponse(questionRepository.findById(questionId).get(), true);
    }

    public void deleteTestCase(Long testCaseId) {
        TestCase tc = testCaseRepository.findById(testCaseId)
                .orElseThrow(() -> new ResourceNotFoundException("Test case not found"));
        testCaseRepository.delete(tc);
    }

    public QuestionResponse toResponse(Question question, boolean includeHidden) {
        List<TestCase> testCases = includeHidden
                ? testCaseRepository.findByQuestionId(question.getId())
                : testCaseRepository.findByQuestionIdAndIsHiddenFalse(question.getId());

        List<QuestionResponse.TestCaseResponse> tcResponses = testCases.stream()
                .map(tc -> QuestionResponse.TestCaseResponse.builder()
                        .id(tc.getId())
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .isHidden(tc.getIsHidden())
                        .points(tc.getPoints())
                        .build())
                .collect(Collectors.toList());

        return QuestionResponse.builder()
                .id(question.getId())
                .examId(question.getExam().getId())
                .title(question.getTitle())
                .description(question.getDescription())
                .constraints(question.getConstraints())
                .sampleInput(question.getSampleInput())
                .sampleOutput(question.getSampleOutput())
                .difficulty(question.getDifficulty())
                .points(question.getPoints())
                .orderIndex(question.getOrderIndex())
                .timeLimitMs(question.getTimeLimitMs())
                .memoryLimitMb(question.getMemoryLimitMb())
                .testCases(tcResponses)
                .build();
    }
}
