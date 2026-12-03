package com.example.tripplanner.dto;

import java.util.List;

public record PackingSuggestionResponse(
        double temperature,
        int weatherCode,
        double windSpeed,
        List<String> suggestedItems,
        List<String> alerts
) {
}