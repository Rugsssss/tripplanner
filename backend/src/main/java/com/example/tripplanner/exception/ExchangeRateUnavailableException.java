package com.example.tripplanner.exception;

public class ExchangeRateUnavailableException extends RuntimeException {

    public ExchangeRateUnavailableException(String currency, Throwable cause) {
        super("Couldn't get the " + currency
                + " exchange rate right now. Try again, or enter the amount in AUD.",
                cause);
    }
}
