package com.knust.examplatform.repository;

import com.knust.examplatform.model.Exam;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ExamRepository extends JpaRepository<Exam, Long> {
    List<Exam> findByIsPublishedTrue();

    @Query("SELECT e FROM Exam e WHERE e.isPublished = true AND e.startTime <= :now AND e.endTime >= :now")
    List<Exam> findActiveExams(@Param("now") LocalDateTime now);

    long countByIsPublishedTrue();
}
