package com.knust.examplatform.dto.question;

import com.knust.examplatform.model.Question;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class QuestionResponse {
    private Long id;
    private Long examId;
    private String title;
    private String description;
    private String constraints;
    private String sampleInput;
    private String sampleOutput;
    private Question.Difficulty difficulty;
    private Integer points;
    private Integer orderIndex;
    private Integer timeLimitMs;
    private Integer memoryLimitMb;
    private List<TestCaseResponse> testCases;

    @Data
    @Builder
    public static class TestCaseResponse {
        private Long id;
        private String input;
        private String expectedOutput;
        private Boolean isHidden;
        private Integer points;
    }
}
