package com.knust.examplatform.service;

import com.knust.examplatform.dto.submission.SubmissionRequest;
import com.knust.examplatform.dto.submission.SubmissionResponse;
import com.knust.examplatform.exception.BadRequestException;
import com.knust.examplatform.exception.ResourceNotFoundException;
import com.knust.examplatform.model.*;
import com.knust.examplatform.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final SubmissionResultRepository resultRepository;
    private final ExamSessionRepository sessionRepository;
    private final QuestionRepository questionRepository;
    private final TestCaseRepository testCaseRepository;
    private final SessionViolationRepository violationRepository;
    private final JudgeService judgeService;

    @Transactional
    public SubmissionResponse submitCode(SubmissionRequest request, User student) {
        ExamSession session = sessionRepository.findById(request.getSessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        if (!session.getStudent().getId().equals(student.getId())) {
            throw new BadRequestException("Session does not belong to this student");
        }

        if (session.getStatus() != ExamSession.SessionStatus.IN_PROGRESS) {
            throw new BadRequestException("Exam session is not in progress");
        }

        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(session.getExam().getEndTime())) {
            throw new BadRequestException("Exam time has expired");
        }

        long violationCount = violationRepository.countBySessionId(session.getId());
        if (violationCount >= 3) {
            throw new BadRequestException("Session has been auto-submitted due to violations");
        }

        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));

        Submission submission = Submission.builder()
                .session(session)
                .question(question)
                .student(student)
                .code(request.getCode())
                .languageId(request.getLanguageId())
                .status(Submission.SubmissionStatus.RUNNING)
                .build();
        submission = submissionRepository.save(submission);

        List<TestCase> allTestCases = testCaseRepository.findByQuestionId(question.getId());
        List<JudgeService.JudgeResult> judgeResults = judgeService.judgeSubmission(
                request.getCode(), request.getLanguageId(), allTestCases);

        int totalScore = 0;
        int passedCount = 0;
        int maxExecTime = 0;
        String errorMessage = null;
        List<SubmissionResult> results = new ArrayList<>();

        for (int i = 0; i < allTestCases.size(); i++) {
            TestCase tc = allTestCases.get(i);
            JudgeService.JudgeResult jr = i < judgeResults.size() ? judgeResults.get(i)
                    : new JudgeService.JudgeResult(false, "", 0, "ERROR", "No result");

            SubmissionResult.ResultStatus resultStatus;
            if (jr.passed()) {
                resultStatus = SubmissionResult.ResultStatus.PASSED;
                totalScore += tc.getPoints();
                passedCount++;
            } else if ("Time Limit Exceeded".equals(jr.status()) || "TIME_LIMIT_EXCEEDED".equals(jr.status())) {
                resultStatus = SubmissionResult.ResultStatus.TIME_LIMIT_EXCEEDED;
            } else if ("Runtime Error".equals(jr.status()) || jr.status().contains("Runtime")) {
                resultStatus = SubmissionResult.ResultStatus.RUNTIME_ERROR;
            } else {
                resultStatus = SubmissionResult.ResultStatus.FAILED;
            }

            if (jr.errorMessage() != null && !jr.errorMessage().isBlank() && errorMessage == null) {
                errorMessage = jr.errorMessage();
            }
            if (jr.executionTimeMs() > maxExecTime) maxExecTime = jr.executionTimeMs();

            SubmissionResult result = SubmissionResult.builder()
                    .submission(submission)
                    .testCase(tc)
                    .status(resultStatus)
                    .actualOutput(jr.actualOutput())
                    .executionTimeMs(jr.executionTimeMs())
                    .build();
            results.add(result);
        }

        resultRepository.saveAll(results);

        // Determine overall status
        Submission.SubmissionStatus overallStatus;
        if (errorMessage != null && errorMessage.contains("compilation") || errorMessage != null && errorMessage.contains("error")) {
            overallStatus = Submission.SubmissionStatus.COMPILATION_ERROR;
        } else if (passedCount == allTestCases.size()) {
            overallStatus = Submission.SubmissionStatus.ACCEPTED;
        } else if (passedCount == 0) {
            overallStatus = Submission.SubmissionStatus.WRONG_ANSWER;
        } else {
            overallStatus = Submission.SubmissionStatus.WRONG_ANSWER;
        }

        submission.setStatus(overallStatus);
        submission.setScore(totalScore);
        submission.setTotalTestCases(allTestCases.size());
        submission.setPassedTestCases(passedCount);
        submission.setExecutionTimeMs(maxExecTime > 0 ? maxExecTime : null);
        submission.setErrorMessage(errorMessage);
        submission = submissionRepository.save(submission);

        return toResponse(submission, results, allTestCases);
    }

    public SubmissionResponse getSubmission(Long id, User student) {
        Submission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        List<SubmissionResult> results = resultRepository.findBySubmissionId(id);
        List<TestCase> testCases = testCaseRepository.findByQuestionId(submission.getQuestion().getId());
        return toResponse(submission, results, testCases);
    }

    public List<SubmissionResponse> getSessionSubmissions(Long sessionId) {
        return submissionRepository.findBySessionId(sessionId).stream()
                .map(sub -> {
                    List<SubmissionResult> results = resultRepository.findBySubmissionId(sub.getId());
                    List<TestCase> tcs = testCaseRepository.findByQuestionId(sub.getQuestion().getId());
                    return toResponse(sub, results, tcs);
                }).collect(Collectors.toList());
    }

    public SubmissionResponse getBestSubmission(Long questionId, User student) {
        List<Submission> submissions = submissionRepository.findBestByStudentAndQuestion(student.getId(), questionId);
        if (submissions.isEmpty()) {
            throw new ResourceNotFoundException("No submissions found");
        }
        Submission best = submissions.get(0);
        List<SubmissionResult> results = resultRepository.findBySubmissionId(best.getId());
        List<TestCase> tcs = testCaseRepository.findByQuestionId(questionId);
        return toResponse(best, results, tcs);
    }

    private SubmissionResponse toResponse(Submission submission, List<SubmissionResult> results, List<TestCase> testCases) {
        List<SubmissionResponse.SubmissionResultResponse> resultResponses = results.stream()
                .map(r -> {
                    TestCase tc = testCases.stream()
                            .filter(t -> t.getId().equals(r.getTestCase().getId()))
                            .findFirst().orElse(r.getTestCase());

                    return SubmissionResponse.SubmissionResultResponse.builder()
                            .id(r.getId())
                            .testCaseId(tc.getId())
                            .isHidden(tc.getIsHidden())
                            .input(tc.getIsHidden() ? null : tc.getInput())
                            .expectedOutput(tc.getIsHidden() ? null : tc.getExpectedOutput())
                            .status(r.getStatus())
                            .actualOutput(tc.getIsHidden() ? null : r.getActualOutput())
                            .executionTimeMs(r.getExecutionTimeMs())
                            .build();
                }).collect(Collectors.toList());

        return SubmissionResponse.builder()
                .id(submission.getId())
                .sessionId(submission.getSession().getId())
                .questionId(submission.getQuestion().getId())
                .questionTitle(submission.getQuestion().getTitle())
                .studentId(submission.getStudent().getId())
                .code(submission.getCode())
                .languageId(submission.getLanguageId())
                .status(submission.getStatus())
                .score(submission.getScore())
                .totalTestCases(submission.getTotalTestCases())
                .passedTestCases(submission.getPassedTestCases())
                .executionTimeMs(submission.getExecutionTimeMs())
                .memoryUsedKb(submission.getMemoryUsedKb())
                .errorMessage(submission.getErrorMessage())
                .submittedAt(submission.getSubmittedAt())
                .results(resultResponses)
                .build();
    }
}
