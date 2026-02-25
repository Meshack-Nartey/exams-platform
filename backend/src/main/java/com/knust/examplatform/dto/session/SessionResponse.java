package com.knust.examplatform.dto.session;

import com.knust.examplatform.dto.question.QuestionResponse;
import com.knust.examplatform.model.ExamSession;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class SessionResponse {
    private Long id;
    private Long examId;
    private String examTitle;
    private LocalDateTime startedAt;
    private LocalDateTime examEndTime;
    private ExamSession.SessionStatus status;
    private Integer totalScore;
    private long timeRemainingSeconds;
    private List<QuestionResponse> questions;
}
