package com.krikbuzz.backend.cricket.ball.dto;

import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.entity.WicketType;

import java.time.Instant;

public record BallResponse(
        Long id,
        Long matchId,
        String matchSlug,
        Long inningsId,
        Short inningsNumber,
        Long sequenceNo,
        Long seq,

        Short overNumber,
        Integer over,
        Short deliveryInOver,
        Integer ball,

        Long strikerId,
        String strikerName,
        Long nonStrikerId,
        String nonStrikerName,
        Long bowlerId,
        String bowlerName,

        Short batterRuns,
        Short extras,
        Short totalRuns,
        Integer runs,

        ExtraType extraType,
        Boolean legalDelivery,

        Boolean wicket,
        WicketType wicketType,
        Long dismissedPlayerId,
        String dismissedPlayerName,

        String commentary,
        Instant createdAt,
        String timestamp
) {
}
