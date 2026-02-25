package com.knust.examplatform.dto.submission;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SubmissionRequest {
    @NotNull
    private Long sessionId;
    @NotNull
    private Long questionId;
    @NotBlank
    private String code;
    @NotNull
    private Integer languageId;
}
