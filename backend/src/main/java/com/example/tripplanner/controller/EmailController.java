package com.example.tripplanner.controller;

import com.example.tripplanner.dto.TravelWrappedResponse;
import com.example.tripplanner.service.EmailService;
import com.example.tripplanner.service.TravelWrappedService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/email")
public class EmailController {

    private final EmailService emailService;
    private final TravelWrappedService travelWrappedService;

    public EmailController(
            EmailService emailService,
            TravelWrappedService travelWrappedService) {

        this.emailService = emailService;
        this.travelWrappedService = travelWrappedService;
    }

    @PostMapping("/travel-wrapped")
    public String sendTravelWrapped(
            Authentication authentication) {

        String userEmail =
                authentication.getName();

        TravelWrappedResponse wrapped =
                travelWrappedService
                        .generateForUser(
                                userEmail);

        emailService.sendTravelWrapped(
                userEmail,
                wrapped);

        return "Travel Wrapped sent successfully";
    }
}