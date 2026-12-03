package com.example.tripplanner.dto;

public record WeatherResponse(
    double temperature,
    int weatherCode,
    double windSpeed
) {}