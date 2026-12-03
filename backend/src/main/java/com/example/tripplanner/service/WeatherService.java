package com.example.tripplanner.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import com.example.tripplanner.dto.OpenMeteoResponse;
import com.example.tripplanner.dto.WeatherResponse;

@Service
public class WeatherService {

    private final RestTemplate restTemplate;

    public WeatherService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public WeatherResponse getCurrentWeather(
            double latitude,
            double longitude) {

        String url =
                "https://api.open-meteo.com/v1/forecast"
                        + "?latitude=" + latitude
                        + "&longitude=" + longitude
                        + "&current=temperature_2m,weather_code,wind_speed_10m";

        OpenMeteoResponse response =
                restTemplate.getForObject(
                        url,
                        OpenMeteoResponse.class);

        if (response == null || response.current() == null) {
            throw new RuntimeException(
                    "Unable to retrieve weather data");
        }

        return new WeatherResponse(
                response.current().temperature(),
                response.current().weatherCode(),
                response.current().windSpeed());
    }

    public List<String> getAlerts(
            double temperature,
            int weatherCode,
            double windSpeed) {

        List<String> alerts =
                new ArrayList<>();

        if (temperature >= 30) {
            alerts.add(
                "High temperatures expected. Bring sunscreen and stay hydrated.");
        }

        if (temperature <= 5) {
            alerts.add(
                "Cold weather expected. Pack warm layers.");
        }

        if (windSpeed >= 30) {
            alerts.add(
                "Strong winds forecast. Bring a windbreaker.");
        }

        if (isRain(weatherCode)) {
            alerts.add(
                "Rain expected. Pack an umbrella.");
        }

        return alerts;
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