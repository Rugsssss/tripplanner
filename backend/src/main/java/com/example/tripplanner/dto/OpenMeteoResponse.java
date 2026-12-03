package com.example.tripplanner.dto;
import com.fasterxml.jackson.annotation.JsonProperty;

public record OpenMeteoResponse(
    CurrentWeather current
) {

    public record CurrentWeather(
        @JsonProperty("temperature_2m")
        double temperature,

        @JsonProperty("weather_code")
        int weatherCode,

        @JsonProperty("wind_speed_10m")
        double windSpeed
    ) {}
}