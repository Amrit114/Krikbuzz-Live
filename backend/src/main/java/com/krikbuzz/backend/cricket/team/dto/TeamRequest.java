
package com.krikbuzz.backend.cricket.team.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TeamRequest(

        @NotBlank(message = "Team name is required")
        @Size(max = 100, message = "Team name cannot exceed 100 characters")
        String name,

        @NotBlank(message = "Short name is required")
        @Size(min = 2, max = 10,
                message = "Short name must contain 2 to 10 characters")
        String shortName,

        @Size(max = 100, message = "Country cannot exceed 100 characters")
        String country
) {
}
