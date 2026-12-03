package com.example.tripplanner.exception;

public class ExpenseAccessDeniedException extends RuntimeException {

    public ExpenseAccessDeniedException() {
        super("You are not allowed to modify this expense");
    }
}