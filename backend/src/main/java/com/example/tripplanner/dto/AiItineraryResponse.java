package com.example.tripplanner.dto;

import java.util.List;

public record AiItineraryResponse(
        String summary,
        String currency,
        List<AiSuggestedItem> items) {
}
