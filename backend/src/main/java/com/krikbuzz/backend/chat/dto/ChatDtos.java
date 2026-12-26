package com.krikbuzz.backend.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class ChatDtos {
    private ChatDtos() {}

    public record ChatSendRequest(
            @NotBlank(message = "Message text is required")
            @Size(max = 500, message = "Message cannot exceed 500 characters")
            String text
    ) {}

    public record ChatMessageResponse(
            Long id,
            Long matchId,
            String matchSlug,
            Long userId,
            String username,
            String text,
            String status,
            Instant createdAt
    ) {}
}
