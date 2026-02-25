package com.knust.examplatform.repository;

import com.knust.examplatform.model.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    List<Submission> findBySessionId(Long sessionId);
    List<Submission> findByStudentIdAndQuestionId(Long studentId, Long questionId);

    @Query("SELECT s FROM Submission s WHERE s.student.id = :studentId AND s.question.id = :questionId ORDER BY s.score DESC")
    List<Submission> findBestByStudentAndQuestion(@Param("studentId") Long studentId, @Param("questionId") Long questionId);

    @Query("SELECT COUNT(s) FROM Submission s WHERE s.submittedAt >= :since")
    long countSubmissionsSince(@Param("since") LocalDateTime since);

    Optional<Submission> findTopBySessionIdAndQuestionIdOrderByScoreDesc(Long sessionId, Long questionId);
}
