package com.knust.examplatform.repository;

import com.knust.examplatform.model.SessionViolation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SessionViolationRepository extends JpaRepository<SessionViolation, Long> {
    List<SessionViolation> findBySessionIdOrderByOccurredAtAsc(Long sessionId);
    long countBySessionId(Long sessionId);
}
