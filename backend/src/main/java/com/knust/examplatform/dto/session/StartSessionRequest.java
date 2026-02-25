package com.knust.examplatform.dto.session;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class StartSessionRequest {
    @NotNull
    private Long examId;
    private String accessCode;
}
