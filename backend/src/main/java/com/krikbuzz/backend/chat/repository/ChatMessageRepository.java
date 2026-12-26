package com.krikbuzz.backend.chat.repository;

import com.krikbuzz.backend.chat.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findTop100ByMatchIdAndStatusOrderByCreatedAtDesc(Long matchId, String status);
    List<ChatMessage> findTop50ByStatusOrderByCreatedAtDesc(String status);
    long countByStatus(String status);
}
