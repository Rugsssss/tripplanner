package com.example.tripplanner.controller;

import com.example.tripplanner.dto.CurrencyConversionResponse;
import com.example.tripplanner.service.ExchangeRateService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/currencies")
public class CurrencyController {

    private final ExchangeRateService exchangeRateService;

    public CurrencyController(ExchangeRateService exchangeRateService) {
        this.exchangeRateService = exchangeRateService;
    }

    // live preview for the expense form, e.g. ¥3,000 -> $27.16 AUD
    @GetMapping("/convert")
    public CurrencyConversionResponse convertToAud(
            @RequestParam BigDecimal amount,
            @RequestParam String currency,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        String code = ExchangeRateService.normalizeCurrency(currency);
        BigDecimal rate = exchangeRateService.getRateToAud(code, date);

        return new CurrencyConversionResponse(
                code,
                amount,
                rate,
                ExchangeRateService.toAud(amount, rate));
    }
}
