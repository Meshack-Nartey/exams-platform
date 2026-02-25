package com.knust.examplatform.repository;

import com.knust.examplatform.model.ExamEnrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExamEnrollmentRepository extends JpaRepository<ExamEnrollment, Long> {
    boolean existsByExamIdAndStudentId(Long examId, Long studentId);
    Optional<ExamEnrollment> findByExamIdAndStudentId(Long examId, Long studentId);

    @Query("SELECT en FROM ExamEnrollment en JOIN FETCH en.exam WHERE en.student.id = :studentId")
    List<ExamEnrollment> findByStudentIdWithExam(@Param("studentId") Long studentId);

    @Query("SELECT en FROM ExamEnrollment en JOIN FETCH en.student WHERE en.exam.id = :examId")
    List<ExamEnrollment> findByExamIdWithStudent(@Param("examId") Long examId);

    long countByExamId(Long examId);
}
