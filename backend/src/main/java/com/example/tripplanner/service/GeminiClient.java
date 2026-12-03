package com.example.tripplanner.service;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.example.tripplanner.exception.AiUnavailableException;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Thin wrapper around Gemini's generateContent REST endpoint.
 *
 * Asks for JSON matching a response schema and returns it parsed. The API key
 * comes from the GEMINI_API_KEY environment variable and never leaves the
 * backend; without it, AI features report themselves as unavailable.
 *
 * If the main model is busy, rate-limited, failing or unavailable, the request
 * is retried once on the fallback model (GEMINI_FALLBACK_MODEL; empty turns
 * this off). Timeouts aren't retried: a second long wait is worse than an
 * error.
 */
@Component
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

    // 404: model retired for this key; 429: rate limit; 500/503: overloaded.
    private static final Set<Integer> RETRY_ON_FALLBACK = Set.of(404, 429, 500, 503);

    private final String apiKey;
    private final String model;
    private final String fallbackModel;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    @Autowired
    public GeminiClient(
            @Value("${gemini.api-key:}") String apiKey,
            @Value("${gemini.model:gemini-3.5-flash}") String model,
            @Value("${gemini.fallback-model:gemini-3.5-flash-lite}") String fallbackModel,
            ObjectMapper objectMapper) {
        this(apiKey, model, fallbackModel, objectMapper, defaultRestClient());
    }

    // Tests pass a RestClient bound to a mock server.
    GeminiClient(
            String apiKey,
            String model,
            String fallbackModel,
            ObjectMapper objectMapper,
            RestClient restClient) {
        this.apiKey = apiKey;
        this.model = model;
        this.fallbackModel = fallbackModel;
        this.objectMapper = objectMapper;
        this.restClient = restClient;
    }

    private static RestClient defaultRestClient() {
        // Generating a multi-day plan can take tens of seconds.
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build());
        requestFactory.setReadTimeout(Duration.ofSeconds(90));

        return RestClient.builder()
                .baseUrl(BASE_URL)
                .requestFactory(requestFactory)
                .build();
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    /**
     * Sends one prompt and returns the model's JSON answer.
     *
     * @param systemInstruction how the model should behave
     * @param prompt the request, including any user-supplied text
     * @param responseSchema OpenAPI-style schema the answer must follow
     */
    public JsonNode generateJson(
            String systemInstruction,
            String prompt,
            Map<String, Object> responseSchema) {

        if (!isConfigured()) {
            throw new AiUnavailableException(
                    "AI planning isn't set up on this server yet.");
        }

        Map<String, Object> body = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", systemInstruction))),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "responseSchema", responseSchema,
                        "temperature", 0.7));

        JsonNode response;
        try {
            try {
                response = send(model, body);
            } catch (RestClientResponseException ex) {
                int status = ex.getStatusCode().value();
                if (fallbackModel == null || fallbackModel.isBlank()
                        || fallbackModel.equals(model)
                        || !RETRY_ON_FALLBACK.contains(status)) {
                    throw ex;
                }
                log.info("Gemini model {} failed with status {}; retrying on {}",
                        model, status, fallbackModel);
                response = send(fallbackModel, body);
            }
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            log.warn("Gemini request failed with status {}: {}", status, ex.getResponseBodyAsString());
            if (status == 429 || status == 503) {
                throw new AiUnavailableException(
                        "The AI planner is busy right now. Please try again in a minute.");
            }
            throw new AiUnavailableException("The AI planner couldn't respond. Please try again.");
        } catch (RestClientException ex) {
            log.warn("Gemini request failed: {}", ex.getMessage());
            throw new AiUnavailableException("The AI planner couldn't respond. Please try again.");
        }

        // Thinking models can split a reply into reasoning parts ("thought":
        // true) and answer parts; only the answer is the JSON we asked for.
        StringBuilder answer = new StringBuilder();
        if (response != null) {
            for (JsonNode part : response.path("candidates").path(0).path("content").path("parts")) {
                if (!part.path("thought").asBoolean(false)) {
                    answer.append(part.path("text").asString(""));
                }
            }
        }
        String text = answer.toString();

        if (text.isBlank()) {
            log.warn("Gemini returned no text: {}", response);
            throw new AiUnavailableException(
                    "The AI planner couldn't answer that. Try rephrasing your request.");
        }

        try {
            return objectMapper.readTree(text);
        } catch (JacksonException ex) {
            log.warn("Gemini returned invalid JSON: {}", text);
            throw new AiUnavailableException(
                    "The AI planner returned something unexpected. Please try again.");
        }
    }

    private JsonNode send(String modelName, Map<String, Object> body) {
        return restClient.post()
                .uri("/models/{model}:generateContent", modelName)
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class);
    }
}
