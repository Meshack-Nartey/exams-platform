package com.knust.examplatform.dto.violation;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ViolationRequest {
    @NotBlank
    private String reason;
    private Integer count;
    private String timestamp;
}
