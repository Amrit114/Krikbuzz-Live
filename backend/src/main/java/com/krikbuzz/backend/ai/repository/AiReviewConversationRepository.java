package com.krikbuzz.backend.ai.repository;

import com.krikbuzz.backend.ai.entity.AiReviewConversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiReviewConversationRepository extends JpaRepository<AiReviewConversation, Long> {
    List<AiReviewConversation> findByUserIdOrderByUpdatedAtDesc(Long userId);
}
