package com.example.tripplanner.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import com.example.tripplanner.dto.TravelWrappedResponse;
import org.springframework.stereotype.Service;
@Service 
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(
            JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendTravelWrapped(
            String toEmail,
            TravelWrappedResponse wrapped) {

        SimpleMailMessage message =
                new SimpleMailMessage();

        message.setTo(toEmail);

        message.setSubject(
                "Your TripPlanner Travel Wrapped");

        message.setText(
"""
🎒 Travel Wrapped

✈️ Trips Completed: %d
🌍 Destinations Visited: %d
📅 Days Travelled: %d
📅 Favourite Travel Day: %s
📆 Weekdays Travelled: %d

🏆 Top Achievement:
%s
"""
.formatted(
        wrapped.tripCount(),
        wrapped.destinationCount(),
        wrapped.daysTravelled(),
        wrapped.favouriteTravelDay(),
        wrapped.weekdaysTravelled(),
        wrapped.topAchievement()));

        mailSender.send(message);
    }
}