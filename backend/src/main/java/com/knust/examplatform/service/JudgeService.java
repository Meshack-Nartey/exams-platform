package com.knust.examplatform.service;

import com.knust.examplatform.model.TestCase;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class JudgeService {

    @Value("${judge0.api.url}")
    private String judge0Url;

    @Value("${judge0.api.key}")
    private String judge0ApiKey;

    @Value("${judge0.api.host}")
    private String judge0Host;

    private final RestTemplate restTemplate = new RestTemplate();

    public record JudgeResult(
            boolean passed,
            String actualOutput,
            int executionTimeMs,
            String status,
            String errorMessage
    ) {}

    public List<JudgeResult> judgeSubmission(String code, int languageId, List<TestCase> testCases) {
        List<JudgeResult> results = new ArrayList<>();

        for (TestCase tc : testCases) {
            JudgeResult result = judgeTestCase(code, languageId, tc);
            results.add(result);
        }

        return results;
    }

    private JudgeResult judgeTestCase(String code, int languageId, TestCase tc) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-RapidAPI-Key", judge0ApiKey);
            headers.set("X-RapidAPI-Host", judge0Host);

            Map<String, Object> body = new HashMap<>();
            body.put("source_code", Base64.getEncoder().encodeToString(code.getBytes()));
            body.put("language_id", languageId);
            body.put("stdin", Base64.getEncoder().encodeToString(
                    (tc.getInput() != null ? tc.getInput() : "").getBytes()));
            body.put("expected_output", Base64.getEncoder().encodeToString(
                    (tc.getExpectedOutput() != null ? tc.getExpectedOutput() : "").getBytes()));
            body.put("cpu_time_limit", 2.0);
            body.put("memory_limit", 262144);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

            String submitUrl = judge0Url + "/submissions?base64_encoded=true";
            ResponseEntity<Map> response = restTemplate.postForEntity(submitUrl, request, Map.class);

            if (response.getBody() == null || !response.getBody().containsKey("token")) {
                return new JudgeResult(false, "", 0, "ERROR", "No token returned from Judge0");
            }

            String token = (String) response.getBody().get("token");
            return pollResult(token, headers);

        } catch (Exception e) {
            log.error("Judge0 error: {}", e.getMessage());
            return new JudgeResult(false, "", 0, "ERROR", e.getMessage());
        }
    }

    @SuppressWarnings("unchecked")
    private JudgeResult pollResult(String token, HttpHeaders headers) throws InterruptedException {
        String pollUrl = judge0Url + "/submissions/" + token + "?base64_encoded=true";
        HttpEntity<Void> request = new HttpEntity<>(headers);

        for (int attempt = 0; attempt < 30; attempt++) {
            Thread.sleep(1000);
            try {
                ResponseEntity<Map> response = restTemplate.exchange(pollUrl, HttpMethod.GET, request, Map.class);
                Map<String, Object> data = response.getBody();
                if (data == null) continue;

                Map<String, Object> statusObj = (Map<String, Object>) data.get("status");
                if (statusObj == null) continue;

                int statusId = (int) statusObj.get("id");
                if (statusId <= 2) continue; // IN_QUEUE or PROCESSING

                String statusDesc = (String) statusObj.get("description");

                // Decode outputs
                String actualOutput = decodeBase64((String) data.get("stdout"));
                String stderr = decodeBase64((String) data.get("stderr"));
                String compileOutput = decodeBase64((String) data.get("compile_output"));

                double execTimeSeconds = data.get("time") != null
                        ? Double.parseDouble(data.get("time").toString()) : 0;
                int execTimeMs = (int) (execTimeSeconds * 1000);

                String errorMessage = null;
                if (compileOutput != null && !compileOutput.isBlank()) {
                    errorMessage = compileOutput;
                } else if (stderr != null && !stderr.isBlank()) {
                    errorMessage = stderr;
                }

                // Status 3 = Accepted
                boolean passed = statusId == 3;

                return new JudgeResult(passed, actualOutput != null ? actualOutput : "", execTimeMs, statusDesc, errorMessage);

            } catch (Exception e) {
                log.warn("Poll attempt {} failed: {}", attempt, e.getMessage());
            }
        }

        return new JudgeResult(false, "", 0, "TIME_LIMIT_EXCEEDED", "Polling timeout");
    }

    private String decodeBase64(String encoded) {
        if (encoded == null || encoded.isBlank()) return "";
        try {
            return new String(Base64.getDecoder().decode(encoded)).trim();
        } catch (Exception e) {
            return encoded;
        }
    }
}
