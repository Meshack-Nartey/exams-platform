package com.knust.examplatform.dto.question;

import com.knust.examplatform.model.Question;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class QuestionRequest {
    @NotNull
    private Long examId;
    @NotBlank
    private String title;
    private String description;
    private String constraints;
    private String sampleInput;
    private String sampleOutput;
    @NotNull
    private Question.Difficulty difficulty;
    @NotNull
    private Integer points;
    private Integer orderIndex;
    private Integer timeLimitMs = 2000;
    private Integer memoryLimitMb = 256;
    private List<TestCaseRequest> testCases;

    @Data
    public static class TestCaseRequest {
        private String input;
        private String expectedOutput;
        private Boolean isHidden = false;
        private Integer points = 0;
    }
}
