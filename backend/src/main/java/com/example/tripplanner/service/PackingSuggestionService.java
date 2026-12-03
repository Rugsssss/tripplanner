package com.example.tripplanner.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class PackingSuggestionService {

    public List<String> getSuggestions(
            double temperature,
            int weatherCode,
            double windSpeed) {

        List<String> suggestions =
                new ArrayList<>();

        if (temperature < 5) {
            suggestions.add("Thermals");
            suggestions.add("Puffer jacket");
            suggestions.add("Gloves");
            suggestions.add("Beanie");
        }

        if (temperature >= 5 && temperature < 15) {
            suggestions.add("Jacket");
            suggestions.add("Long pants");
            suggestions.add("Sweater");
        }

        if (temperature >= 15 && temperature < 25) {
            suggestions.add("Light jacket");
            suggestions.add("Comfortable walking shoes");
        }

        if (temperature >= 25) {
            suggestions.add("Sunscreen");
            suggestions.add("Hat");
            suggestions.add("Sunglasses");
            suggestions.add("Shorts");
        }

        if (isRain(weatherCode)) {
            suggestions.add("Umbrella");
            suggestions.add("Rain jacket");
        }

        if (windSpeed > 30) {
            suggestions.add("Windbreaker");
        }

        return suggestions;
    }

    private boolean isRain(int code) {

        return code == 51
                || code == 53
                || code == 55
                || code == 61
                || code == 63
                || code == 65
                || code == 80
                || code == 81
                || code == 82;
    }
}