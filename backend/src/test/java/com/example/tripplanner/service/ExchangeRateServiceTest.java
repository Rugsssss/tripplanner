package com.example.tripplanner.service;

import com.example.tripplanner.exception.ExchangeRateUnavailableException;
import com.example.tripplanner.exception.UnsupportedCurrencyException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class ExchangeRateServiceTest {

    private static final LocalDate RATE_DATE = LocalDate.of(2026, 10, 20);

    private MockRestServiceServer server;

    private ExchangeRateService exchangeRateService;

    @BeforeEach
    void setUp() {
        RestTemplate restTemplate = new RestTemplate();

        server = MockRestServiceServer.bindTo(restTemplate).build();

        exchangeRateService = new ExchangeRateService(restTemplate);
    }

    @Test
    void getRateToAud_forAud_returnsOneWithoutCallingTheApi() {
        assertEquals(
                BigDecimal.ONE,
                exchangeRateService.getRateToAud("AUD", RATE_DATE));

        server.verify();
    }

    @Test
    void getRateToAud_forPastDate_fetchesThatDaysRate() {
        server.expect(requestTo(rateUrl(RATE_DATE, "JPY")))
                .andExpect(method(HttpMethod.GET))
                .andRespond(rateResponse("JPY", RATE_DATE, "0.0090538"));

        assertEquals(
                new BigDecimal("0.0090538"),
                exchangeRateService.getRateToAud("JPY", RATE_DATE));

        server.verify();
    }

    @Test
    void getRateToAud_sameCurrencyAndDayTwice_onlyCallsTheApiOnce() {
        server.expect(ExpectedCount.once(), requestTo(rateUrl(RATE_DATE, "JPY")))
                .andRespond(rateResponse("JPY", RATE_DATE, "0.0090538"));

        exchangeRateService.getRateToAud("JPY", RATE_DATE);
        exchangeRateService.getRateToAud("JPY", RATE_DATE);

        server.verify();
    }

    @Test
    void getRateToAud_forFutureDate_usesTodaysRate() {
        LocalDate today = LocalDate.now();

        server.expect(requestTo(rateUrl(today, "USD")))
                .andRespond(rateResponse("USD", today, "1.424"));

        assertEquals(
                new BigDecimal("1.424"),
                exchangeRateService.getRateToAud("USD", today.plusDays(30)));

        server.verify();
    }

    @Test
    void getRateToAud_withoutDate_usesTodaysRate() {
        LocalDate today = LocalDate.now();

        server.expect(requestTo(rateUrl(today, "EUR")))
                .andRespond(rateResponse("EUR", today, "1.6512"));

        assertEquals(
                new BigDecimal("1.6512"),
                exchangeRateService.getRateToAud("EUR", null));

        server.verify();
    }

    @Test
    void getRateToAud_forUnsupportedCurrency_throwsWithoutCallingTheApi() {
        assertThrows(
                UnsupportedCurrencyException.class,
                () -> exchangeRateService.getRateToAud("XYZ", RATE_DATE));

        server.verify();
    }

    @Test
    void getRateToAud_whenApiFails_throwsUnavailableAndTriesAgainNextTime() {
        server.expect(requestTo(rateUrl(RATE_DATE, "JPY")))
                .andRespond(withServerError());

        server.expect(requestTo(rateUrl(RATE_DATE, "JPY")))
                .andRespond(rateResponse("JPY", RATE_DATE, "0.0090538"));

        assertThrows(
                ExchangeRateUnavailableException.class,
                () -> exchangeRateService.getRateToAud("JPY", RATE_DATE));

        // a failure isn't cached, so the next attempt goes back to the API
        assertEquals(
                new BigDecimal("0.0090538"),
                exchangeRateService.getRateToAud("JPY", RATE_DATE));

        server.verify();
    }

    @Test
    void normalizeCurrency_defaultsToAudAndUppercases() {
        assertEquals("AUD", ExchangeRateService.normalizeCurrency(null));
        assertEquals("AUD", ExchangeRateService.normalizeCurrency("  "));
        assertEquals("JPY", ExchangeRateService.normalizeCurrency(" jpy "));
    }

    @Test
    void toAud_roundsToTheNearestCent() {
        assertEquals(
                new BigDecimal("27.16"),
                ExchangeRateService.toAud(
                        new BigDecimal("3000.00"),
                        new BigDecimal("0.0090538")));

        assertEquals(
                new BigDecimal("0.01"),
                ExchangeRateService.toAud(
                        new BigDecimal("1.00"),
                        new BigDecimal("0.005")));
    }

    private static String rateUrl(LocalDate date, String currency) {
        return "https://api.frankfurter.dev/v1/" + date + "?from=" + currency + "&to=AUD";
    }

    private static ResponseCreator rateResponse(
            String currency,
            LocalDate date,
            String rate) {

        String json = """
                {"amount":1.0,"base":"%s","date":"%s","rates":{"AUD":%s}}
                """.formatted(currency, date, rate);

        return withSuccess(json, MediaType.APPLICATION_JSON);
    }
}
