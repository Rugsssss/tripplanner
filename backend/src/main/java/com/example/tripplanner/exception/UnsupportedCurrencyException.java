package com.example.tripplanner.exception;

public class UnsupportedCurrencyException extends RuntimeException {

    public UnsupportedCurrencyException(String currency) {
        super(currency + " isn't a supported currency");
    }
}
