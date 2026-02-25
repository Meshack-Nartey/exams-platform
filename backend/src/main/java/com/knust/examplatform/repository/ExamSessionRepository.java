package com.knust.examplatform.repository;

import com.knust.examplatform.model.ExamSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExamSessionRepository extends JpaRepository<ExamSession, Long> {
    Optional<ExamSession> findByExamIdAndStudentId(Long examId, Long studentId);
    List<ExamSession> findByExamId(Long examId);
    @Query("SELECT s FROM ExamSession s JOIN FETCH s.exam WHERE s.student.id = :studentId ORDER BY s.startedAt DESC")
    List<ExamSession> findByStudentIdWithExam(@Param("studentId") Long studentId);

    List<ExamSession> findByStudentId(Long studentId);

    @Query("SELECT s FROM ExamSession s WHERE s.exam.id = :examId ORDER BY s.totalScore DESC")
    List<ExamSession> findByExamIdOrderByTotalScoreDesc(@Param("examId") Long examId);
}
