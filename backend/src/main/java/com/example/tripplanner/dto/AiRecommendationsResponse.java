package com.example.tripplanner.dto;

import java.util.List;

public record AiRecommendationsResponse(
        String currency,
        List<AiSuggestedItem> places) {
}
