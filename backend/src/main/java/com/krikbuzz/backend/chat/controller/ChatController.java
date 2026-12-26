package com.krikbuzz.backend.chat.controller;

import com.krikbuzz.backend.chat.dto.ChatDtos.*;
import com.krikbuzz.backend.chat.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matches/{matchKey}/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChatMessageResponse sendMessage(
            @PathVariable String matchKey,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChatSendRequest request) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        return chatService.postMessage(matchKey, userId, request.text());
    }

    @GetMapping
    public List<ChatMessageResponse> getMessages(@PathVariable String matchKey) {
        return chatService.getMessages(matchKey);
    }
}
