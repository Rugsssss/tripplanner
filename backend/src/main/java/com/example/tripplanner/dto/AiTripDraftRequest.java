package com.example.tripplanner.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiTripDraftRequest(
        @NotBlank @Size(max = 2000) String message
) {}
