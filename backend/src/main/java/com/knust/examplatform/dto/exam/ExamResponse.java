package com.knust.examplatform.dto.exam;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class ExamResponse {
    private Long id;
    private String title;
    private String description;
    private Integer durationMinutes;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private Boolean isPublished;
    private LocalDateTime createdAt;
    private Long createdById;
    private String createdByName;
    private int questionCount;
    /** True if this exam requires an access code to start. Shown to all roles. */
    private Boolean requiresAccessCode;
    /** The actual code — only populated in admin responses. */
    private String accessCode;
    /** Number of students enrolled — shown to admins. */
    private long enrolledCount;
}
