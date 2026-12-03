package com.example.tripplanner.controller;

import com.example.tripplanner.exception.ExchangeRateUnavailableException;
import com.example.tripplanner.exception.UnsupportedCurrencyException;
import com.example.tripplanner.service.ExchangeRateService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CurrencyController.class)
@AutoConfigureMockMvc(addFilters = false)
class CurrencyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExchangeRateService exchangeRateService;

    @Test
    void convert_returnsTheAmountInAud()
            throws Exception {

        when(exchangeRateService.getRateToAud(
                "JPY",
                LocalDate.of(2026, 10, 20)))
                .thenReturn(new BigDecimal("0.0090538"));

        mockMvc.perform(
                get("/api/currencies/convert")
                        .param("amount", "3000")
                        .param("currency", "jpy")
                        .param("date", "2026-10-20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currency").value("JPY"))
                .andExpect(jsonPath("$.exchangeRate").value(0.0090538))
                .andExpect(jsonPath("$.audAmount").value(27.16));
    }

    @Test
    void convert_withUnsupportedCurrency_returns400()
            throws Exception {

        when(exchangeRateService.getRateToAud(eq("XYZ"), any()))
                .thenThrow(new UnsupportedCurrencyException("XYZ"));

        mockMvc.perform(
                get("/api/currencies/convert")
                        .param("amount", "10")
                        .param("currency", "XYZ"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.currency")
                        .value("XYZ isn't a supported currency"));
    }

    @Test
    void convert_whenRateApiIsDown_returns503()
            throws Exception {

        when(exchangeRateService.getRateToAud(eq("JPY"), any()))
                .thenThrow(new ExchangeRateUnavailableException("JPY", null));

        mockMvc.perform(
                get("/api/currencies/convert")
                        .param("amount", "3000")
                        .param("currency", "JPY"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.currency").exists());
    }
}
