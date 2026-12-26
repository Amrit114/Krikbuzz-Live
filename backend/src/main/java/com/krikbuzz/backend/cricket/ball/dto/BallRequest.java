
package com.krikbuzz.backend.cricket.ball.dto;

import com.krikbuzz.backend.cricket.ball.entity.ExtraType;
import com.krikbuzz.backend.cricket.ball.entity.WicketType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record BallRequest(

        @NotNull
        Long strikerId,

        @NotNull
        Long nonStrikerId,

        @NotNull
        Long bowlerId,

        @NotNull
        @Min(0)
        @Max(7)
        Short batterRuns,

        @NotNull
        ExtraType extraType,

        @NotNull
        @Min(0)
        @Max(100)
        Short extras,

        WicketType wicketType,

        Long dismissedPlayerId

) {
}
