package com.krikbuzz.backend.ai.repository;

import com.krikbuzz.backend.ai.entity.AiReviewMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiReviewMessageRepository extends JpaRepository<AiReviewMessage, Long> {
    List<AiReviewMessage> findByConversationIdOrderByCreatedAtAsc(Long conversationId);
}
