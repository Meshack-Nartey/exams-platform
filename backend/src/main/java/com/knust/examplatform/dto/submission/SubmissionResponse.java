package com.knust.examplatform.dto.submission;

import com.knust.examplatform.model.Submission;
import com.knust.examplatform.model.SubmissionResult;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class SubmissionResponse {
    private Long id;
    private Long sessionId;
    private Long questionId;
    private String questionTitle;
    private Long studentId;
    private String code;
    private Integer languageId;
    private Submission.SubmissionStatus status;
    private Integer score;
    private Integer totalTestCases;
    private Integer passedTestCases;
    private Integer executionTimeMs;
    private Integer memoryUsedKb;
    private String errorMessage;
    private LocalDateTime submittedAt;
    private List<SubmissionResultResponse> results;

    @Data
    @Builder
    public static class SubmissionResultResponse {
        private Long id;
        private Long testCaseId;
        private Boolean isHidden;
        private String input;
        private String expectedOutput;
        private SubmissionResult.ResultStatus status;
        private String actualOutput;
        private Integer executionTimeMs;
    }
}
