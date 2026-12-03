package com.example.tripplanner.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import com.example.tripplanner.exception.AiRateLimitedException;

/**
 * Per-user cap on AI planner requests. Every user shares one Gemini API key
 * and its quota, so without this one person (or a script) could use it all
 * up for everyone, or run up a bill on a paid key.
 */
// ponytail: in-memory, so limits reset on restart and aren't shared between instances; move to the database or Redis if the backend is ever scaled out
@Component
public class AiRateLimiter {

    static final int PER_MINUTE = 5;
    static final int PER_DAY = 50;

    private final Clock clock;
    private final Map<String, Deque<Instant>> requests = new ConcurrentHashMap<>();

    @Autowired
    public AiRateLimiter() {
        this(Clock.systemUTC());
    }

    AiRateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Records a request for this user, or throws if they're over a limit. */
    public void check(String user) {
        Instant now = clock.instant();
        Deque<Instant> history = requests.computeIfAbsent(user, key -> new ArrayDeque<>());

        synchronized (history) {
            Instant dayAgo = now.minus(Duration.ofDays(1));
            while (!history.isEmpty() && !history.peekFirst().isAfter(dayAgo)) {
                history.pollFirst();
            }

            if (history.size() >= PER_DAY) {
                throw new AiRateLimitedException(
                        "You've reached today's limit for the AI planner. Please try again tomorrow.");
            }

            Instant minuteAgo = now.minus(Duration.ofMinutes(1));
            long lastMinute = history.stream().filter(time -> time.isAfter(minuteAgo)).count();
            if (lastMinute >= PER_MINUTE) {
                throw new AiRateLimitedException(
                        "That's a lot of AI requests in a row. Please wait a minute and try again.");
            }

            history.addLast(now);
        }
    }
}
