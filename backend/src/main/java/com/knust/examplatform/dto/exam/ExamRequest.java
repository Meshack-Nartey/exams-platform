package com.knust.examplatform.dto.exam;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ExamRequest {
    @NotBlank
    private String title;
    private String description;
    @NotNull
    private Integer durationMinutes;
    @NotNull
    private LocalDateTime startTime;
    @NotNull
    private LocalDateTime endTime;
    /** Optional access code for exam hall security. Null or blank = no code required. */
    private String accessCode;
}
