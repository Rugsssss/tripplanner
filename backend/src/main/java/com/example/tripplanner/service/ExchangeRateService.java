package com.example.tripplanner.service;

import com.example.tripplanner.dto.FrankfurterResponse;
import com.example.tripplanner.exception.ExchangeRateUnavailableException;
import com.example.tripplanner.exception.UnsupportedCurrencyException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

// Looks up exchange rates from Frankfurter (free, no API key),
// which publishes the European Central Bank's daily reference rates.
@Service
public class ExchangeRateService {

    private static final Logger log = LoggerFactory.getLogger(ExchangeRateService.class);

    public static final String BASE_CURRENCY = "AUD";

    // every currency Frankfurter can convert (GET /v1/currencies)
    public static final Set<String> SUPPORTED_CURRENCIES = Set.of(
            "AUD", "BRL", "CAD", "CHF", "CNY", "CZK", "DKK", "EUR",
            "GBP", "HKD", "HUF", "IDR", "ILS", "INR", "ISK", "JPY",
            "KRW", "MXN", "MYR", "NOK", "NZD", "PHP", "PLN", "RON",
            "SEK", "SGD", "THB", "TRY", "USD", "ZAR");

    private static final String RATE_URL =
            "https://api.frankfurter.dev/v1/{date}?from={currency}&to=" + BASE_CURRENCY;

    private final RestTemplate restTemplate;

    // keyed by "JPY:2026-10-20" so each currency and day is only fetched once
    private final Map<String, BigDecimal> rateCache = new ConcurrentHashMap<>();

    public ExchangeRateService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    // how much 1 unit of `currency` was worth in AUD on `date`
    public BigDecimal getRateToAud(String currency, LocalDate date) {
        if (BASE_CURRENCY.equals(currency)) {
            return BigDecimal.ONE;
        }

        if (!SUPPORTED_CURRENCIES.contains(currency)) {
            throw new UnsupportedCurrencyException(currency);
        }

        // there are no rates for future days yet, so upcoming
        // and undated expenses use the latest one
        LocalDate today = LocalDate.now();
        LocalDate rateDate = date == null || date.isAfter(today) ? today : date;

        String cacheKey = currency + ":" + rateDate;
        BigDecimal cached = rateCache.get(cacheKey);

        if (cached != null) {
            return cached;
        }

        BigDecimal rate = fetchRate(currency, rateDate);
        rateCache.put(cacheKey, rate);

        return rate;
    }

    private BigDecimal fetchRate(String currency, LocalDate date) {
        FrankfurterResponse response;

        try {
            response = restTemplate.getForObject(
                    RATE_URL,
                    FrankfurterResponse.class,
                    date.toString(),
                    currency);
        } catch (RestClientException ex) {
            // the user only sees "try again", so keep the real reason in the server log
            log.warn("Exchange rate lookup failed for {} on {}", currency, date, ex);
            throw new ExchangeRateUnavailableException(currency, ex);
        }

        if (response == null
                || response.rates() == null
                || response.rates().get(BASE_CURRENCY) == null) {
            throw new ExchangeRateUnavailableException(currency, null);
        }

        return response.rates().get(BASE_CURRENCY);
    }

    // null or blank means AUD, so older clients that don't send a currency keep working
    public static String normalizeCurrency(String currency) {
        if (currency == null || currency.isBlank()) {
            return BASE_CURRENCY;
        }

        return currency.trim().toUpperCase(Locale.ROOT);
    }

    // shared by saving and the live preview so both round the same way
    public static BigDecimal toAud(BigDecimal amount, BigDecimal rate) {
        return amount.multiply(rate).setScale(2, RoundingMode.HALF_UP);
    }
}
