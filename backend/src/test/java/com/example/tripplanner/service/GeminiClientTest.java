package com.example.tripplanner.service;

import com.example.tripplanner.exception.AiUnavailableException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.json.JsonMapper;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class GeminiClientTest {

    private static final String BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
    private static final String MAIN = BASE + "main-model:generateContent";
    private static final String BACKUP = BASE + "backup-model:generateContent";

    // A Gemini reply whose text is the JSON {"ok": true}.
    private static final String REPLY = """
            {"candidates": [{"content": {"parts": [{"text": "{\\"ok\\": true}"}]}}]}""";

    private MockRestServiceServer server;
    private RestClient.Builder builder;

    @BeforeEach
    void setUp() {
        builder = RestClient.builder().baseUrl("https://generativelanguage.googleapis.com/v1beta");
        server = MockRestServiceServer.bindTo(builder).build();
    }

    @Test
    void generateJson_whenMainModelWorks_usesItAndSendsTheKey() {
        server.expect(requestTo(MAIN))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "test-key"))
                .andRespond(withSuccess(REPLY, MediaType.APPLICATION_JSON));

        assertThat(client("backup-model").generateJson("system", "prompt", Map.of())
                .path("ok").asBoolean()).isTrue();
        server.verify();
    }

    @Test
    void generateJson_skipsThinkingPartsAndJoinsTheAnswer() {
        server.expect(requestTo(MAIN)).andRespond(withSuccess("""
                {"candidates": [{"content": {"parts": [
                  {"text": "Let me plan this carefully...", "thought": true},
                  {"text": "{\\"ok\\": "},
                  {"text": "true}"}
                ]}}]}""", MediaType.APPLICATION_JSON));

        assertThat(client("backup-model").generateJson("system", "prompt", Map.of())
                .path("ok").asBoolean()).isTrue();
        server.verify();
    }

    @Test
    void generateJson_whenMainModelIsBusy_retriesOnTheFallback() {
        server.expect(requestTo(MAIN)).andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));
        server.expect(requestTo(BACKUP)).andRespond(withSuccess(REPLY, MediaType.APPLICATION_JSON));

        assertThat(client("backup-model").generateJson("system", "prompt", Map.of())
                .path("ok").asBoolean()).isTrue();
        server.verify();
    }

    @Test
    void generateJson_whenMainModelIsRetired_retriesOnTheFallback() {
        server.expect(requestTo(MAIN)).andRespond(withStatus(HttpStatus.NOT_FOUND));
        server.expect(requestTo(BACKUP)).andRespond(withSuccess(REPLY, MediaType.APPLICATION_JSON));

        assertThat(client("backup-model").generateJson("system", "prompt", Map.of())
                .path("ok").asBoolean()).isTrue();
        server.verify();
    }

    @Test
    void generateJson_whenBothModelsAreBusy_reportsBusy() {
        server.expect(requestTo(MAIN)).andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        server.expect(requestTo(BACKUP)).andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));

        assertThatThrownBy(() -> client("backup-model").generateJson("system", "prompt", Map.of()))
                .isInstanceOf(AiUnavailableException.class)
                .hasMessageContaining("busy");
        server.verify();
    }

    @Test
    void generateJson_whenRequestIsRejected_doesNotRetry() {
        // e.g. an invalid API key: the fallback would fail the same way
        server.expect(requestTo(MAIN)).andRespond(withStatus(HttpStatus.BAD_REQUEST));

        assertThatThrownBy(() -> client("backup-model").generateJson("system", "prompt", Map.of()))
                .isInstanceOf(AiUnavailableException.class)
                .hasMessageContaining("couldn't respond");
        server.verify();
    }

    @Test
    void generateJson_whenFallbackIsTurnedOff_doesNotRetry() {
        server.expect(requestTo(MAIN)).andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));

        assertThatThrownBy(() -> client("").generateJson("system", "prompt", Map.of()))
                .isInstanceOf(AiUnavailableException.class);
        server.verify();
    }

    private GeminiClient client(String fallbackModel) {
        return new GeminiClient("test-key", "main-model", fallbackModel,
                JsonMapper.builder().build(), builder.build());
    }
}
