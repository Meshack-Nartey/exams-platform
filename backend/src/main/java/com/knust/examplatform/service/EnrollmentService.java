package com.knust.examplatform.service;

import com.knust.examplatform.exception.BadRequestException;
import com.knust.examplatform.exception.ResourceNotFoundException;
import com.knust.examplatform.model.Exam;
import com.knust.examplatform.model.ExamEnrollment;
import com.knust.examplatform.model.User;
import com.knust.examplatform.repository.ExamEnrollmentRepository;
import com.knust.examplatform.repository.ExamRepository;
import com.knust.examplatform.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EnrollmentService {

    private final ExamRepository examRepository;
    private final ExamEnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Upload a CSV with columns: full_name, index_number, email
     * Creates student accounts (password = index number) and enrolls them in the exam.
     * Processes each row independently so one bad row doesn't fail the whole upload.
     */
    @Transactional
    public Map<String, Object> bulkEnrollFromCsv(Long examId, MultipartFile file) {
        Exam exam = examRepository.findById(examId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));

        // ── Parse CSV ────────────────────────────────────────────────────────
        List<String[]> rows = new ArrayList<>();
        try (BufferedReader br = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {

            String firstLine = br.readLine();
            if (firstLine == null) throw new BadRequestException("CSV file is empty");

            // Strip UTF-8 BOM if present (common in Excel exports)
            if (firstLine.startsWith("\uFEFF")) firstLine = firstLine.substring(1);

            // Auto-detect delimiter: semicolon (Excel EU) or comma
            char delimiter = firstLine.contains(";") ? ';' : ',';

            // Skip first line only if it looks like a header row
            boolean isHeader = firstLine.toLowerCase().contains("name")
                    || firstLine.toLowerCase().contains("email")
                    || firstLine.toLowerCase().contains("index");
            if (!isHeader) {
                rows.add(splitLine(firstLine, delimiter));
            }

            String line;
            while ((line = br.readLine()) != null) {
                if (!line.isBlank()) rows.add(splitLine(line, delimiter));
            }
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new BadRequestException("Cannot read CSV file: " + e.getMessage());
        }

        if (rows.isEmpty()) throw new BadRequestException("CSV file has no data rows");

        // ── Process each row independently ───────────────────────────────────
        int created = 0;
        int enrolled = 0;
        int skipped  = 0;
        List<String> rowErrors = new ArrayList<>();

        for (String[] row : rows) {
            if (row.length < 3) { skipped++; continue; }

            String fullName = unquote(row[0]);
            String indexNum = unquote(row[1]);
            String email    = unquote(row[2]);

            if (email.isBlank()) { skipped++; continue; }

            try {
                User student;
                if (userRepository.existsByEmail(email)) {
                    student = userRepository.findByEmail(email).orElseThrow();
                } else {
                    String password = indexNum.isBlank() ? email : indexNum;
                    student = userRepository.save(User.builder()
                            .fullName(fullName.isBlank() ? email : fullName)
                            .studentId(indexNum.isBlank() ? null : indexNum)
                            .email(email)
                            .passwordHash(passwordEncoder.encode(password))
                            .role(User.Role.STUDENT)
                            .build());
                    created++;
                }

                if (!enrollmentRepository.existsByExamIdAndStudentId(examId, student.getId())) {
                    enrollmentRepository.save(ExamEnrollment.builder()
                            .exam(exam)
                            .student(student)
                            .build());
                    enrolled++;
                } else {
                    skipped++;
                }
            } catch (Exception e) {
                rowErrors.add(email + ": " + e.getMessage());
                skipped++;
            }
        }

        String message = created + " accounts created, " + enrolled + " students enrolled";
        if (!rowErrors.isEmpty()) message += " (" + rowErrors.size() + " rows failed)";

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("created", created);
        result.put("enrolled", enrolled);
        result.put("skipped", skipped);
        result.put("message", message);
        if (!rowErrors.isEmpty()) result.put("errors", rowErrors);
        return result;
    }

    /** Split a CSV line respecting the given delimiter. */
    private String[] splitLine(String line, char delimiter) {
        return line.split(String.valueOf(delimiter), -1);
    }

    /** Remove surrounding double-quotes and trim whitespace. */
    private String unquote(String s) {
        if (s == null) return "";
        s = s.trim();
        if (s.startsWith("\"") && s.endsWith("\"") && s.length() >= 2) {
            s = s.substring(1, s.length() - 1);
        }
        return s.trim();
    }

    public List<Map<String, Object>> getEnrollments(Long examId) {
        return enrollmentRepository.findByExamIdWithStudent(examId).stream()
                .map(en -> {
                    User s = en.getStudent();
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("userId",    s.getId());
                    row.put("fullName",  s.getFullName());
                    row.put("studentId", s.getStudentId() != null ? s.getStudentId() : "");
                    row.put("email",     s.getEmail());
                    row.put("enrolledAt", en.getEnrolledAt());
                    return row;
                })
                .collect(Collectors.toList());
    }

    public void removeEnrollment(Long examId, Long userId) {
        ExamEnrollment enrollment = enrollmentRepository.findByExamIdAndStudentId(examId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found"));
        enrollmentRepository.delete(enrollment);
    }
}
