package com.knust.examplatform.config;

import com.knust.examplatform.model.*;
import com.knust.examplatform.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ExamRepository examRepository;
    private final QuestionRepository questionRepository;
    private final TestCaseRepository testCaseRepository;
    private final ExamEnrollmentRepository enrollmentRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Data already initialized, skipping seed.");
            return;
        }

        log.info("Initializing seed data...");

        // Create admin user
        User admin = User.builder()
                .fullName("System Administrator")
                .email("admin@knust.edu.gh")
                .passwordHash(passwordEncoder.encode("admin123"))
                .role(User.Role.ADMIN)
                .build();
        admin = userRepository.save(admin);

        // Create student user
        User student = User.builder()
                .fullName("John Mensah")
                .email("student@knust.edu.gh")
                .passwordHash(passwordEncoder.encode("student123"))
                .role(User.Role.STUDENT)
                .studentId("20801234")
                .build();
        student = userRepository.save(student);

        // Create sample exam
        Exam exam = Exam.builder()
                .title("CS 101 - Introduction to Programming")
                .description("Sample exam to test the platform. Complete the problems below within the time limit.")
                .durationMinutes(90)
                .startTime(LocalDateTime.now().minusMinutes(5))
                .endTime(LocalDateTime.now().plusHours(2))
                .createdBy(admin)
                .isPublished(true)
                .build();
        exam = examRepository.save(exam);

        // Question 1
        Question q1 = Question.builder()
                .exam(exam)
                .title("Hello World")
                .description("Write a program that prints `Hello, World!` to stdout.")
                .difficulty(Question.Difficulty.EASY)
                .points(10)
                .orderIndex(1)
                .sampleInput("")
                .sampleOutput("Hello, World!")
                .timeLimitMs(2000)
                .memoryLimitMb(256)
                .build();
        q1 = questionRepository.save(q1);

        testCaseRepository.saveAll(List.of(
                TestCase.builder().question(q1).input("").expectedOutput("Hello, World!").isHidden(false).points(5).build(),
                TestCase.builder().question(q1).input("").expectedOutput("Hello, World!").isHidden(true).points(5).build()
        ));

        // Question 2
        Question q2 = Question.builder()
                .exam(exam)
                .title("Sum of Two Numbers")
                .description("Given two integers A and B on a single line separated by a space, print their sum.")
                .constraints("1 ≤ A, B ≤ 10^9")
                .difficulty(Question.Difficulty.EASY)
                .points(20)
                .orderIndex(2)
                .sampleInput("3 5")
                .sampleOutput("8")
                .timeLimitMs(2000)
                .memoryLimitMb(256)
                .build();
        q2 = questionRepository.save(q2);

        testCaseRepository.saveAll(List.of(
                TestCase.builder().question(q2).input("3 5").expectedOutput("8").isHidden(false).points(5).build(),
                TestCase.builder().question(q2).input("10 20").expectedOutput("30").isHidden(true).points(8).build(),
                TestCase.builder().question(q2).input("1000000000 1000000000").expectedOutput("2000000000").isHidden(true).points(7).build()
        ));

        // Enroll seed student in seed exam
        enrollmentRepository.save(ExamEnrollment.builder().exam(exam).student(student).build());

        log.info("Seed data initialized. Admin: admin@knust.edu.gh / admin123 | Student: student@knust.edu.gh / student123");
    }
}
