package com.krikbuzz.backend.websocket;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;

@Component
public class MatchWebSocketHandler extends TextWebSocketHandler {

    private final MatchWebSocketHub hub;

    public MatchWebSocketHandler(MatchWebSocketHub hub) {
        this.hub = hub;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        URI uri = session.getUri();
        String matchId = "demo";
        long since = 0L;

        if (uri != null) {
            var params = UriComponentsBuilder.fromUri(uri).build().getQueryParams();
            String m = params.getFirst("matchId");
            if (m != null && !m.isBlank()) {
                matchId = m.trim();
            }
            String s = params.getFirst("since");
            if (s != null && !s.isBlank()) {
                try {
                    since = Math.max(0L, Long.parseLong(s.trim()));
                } catch (NumberFormatException ignored) {
                    since = 0L;
                }
            }
        }

        hub.registerAndReplay(session, matchId, since);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();
        if ("ping".equalsIgnoreCase(payload.trim()) && session.isOpen()) {
            session.sendMessage(new TextMessage("{\"type\":\"pong\"}"));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        hub.unregister(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        hub.unregister(session);
    }
}
