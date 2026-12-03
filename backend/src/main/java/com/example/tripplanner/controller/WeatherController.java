package com.example.tripplanner.controller;

import com.example.tripplanner.dto.PackingSuggestionResponse;
import com.example.tripplanner.dto.WeatherResponse;
import com.example.tripplanner.service.PackingSuggestionService;
import com.example.tripplanner.service.WeatherService;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WeatherController {

    private final WeatherService weatherService;
    private final PackingSuggestionService packingSuggestionService;

    public WeatherController(WeatherService weatherService, PackingSuggestionService packingSuggestionService) {
        this.weatherService = weatherService;
        this.packingSuggestionService = packingSuggestionService;
    }

    @GetMapping("/api/weather")
    public WeatherResponse getWeather(
            @RequestParam double latitude,
            @RequestParam double longitude) {

        return weatherService.getCurrentWeather(
                latitude,
                longitude);
    }

    @GetMapping("/api/packing")
    public PackingSuggestionResponse getPacking(
            @RequestParam double latitude,
            @RequestParam double longitude) {

        WeatherResponse weather =
                weatherService.getCurrentWeather(
                        latitude,
                        longitude);

        List<String> suggestions =
                packingSuggestionService.getSuggestions(
                        weather.temperature(),
                        weather.weatherCode(),
                        weather.windSpeed());

        List<String> alerts =
                weatherService.getAlerts(
                        weather.temperature(),
                        weather.weatherCode(),
                        weather.windSpeed());

        return new PackingSuggestionResponse(
                weather.temperature(),
                weather.weatherCode(),
                weather.windSpeed(),
                suggestions, alerts);
    }
}
