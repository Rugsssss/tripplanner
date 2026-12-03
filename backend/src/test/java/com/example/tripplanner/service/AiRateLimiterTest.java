package com.example.tripplanner.service;

import com.example.tripplanner.exception.AiRateLimitedException;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AiRateLimiterTest {

    /** A clock the test can move forward. */
    private static final class TestClock extends Clock {
        private Instant now = Instant.parse("2099-01-01T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    private final TestClock clock = new TestClock();
    private final AiRateLimiter limiter = new AiRateLimiter(clock);

    @Test
    void check_blocksBurstsUntilAMinuteHasPassed() {
        for (int i = 0; i < AiRateLimiter.PER_MINUTE; i++) {
            limiter.check("alice@example.com");
        }

        assertThatThrownBy(() -> limiter.check("alice@example.com"))
                .isInstanceOf(AiRateLimitedException.class)
                .hasMessageContaining("wait a minute");

        clock.advance(Duration.ofSeconds(61));
        assertThatCode(() -> limiter.check("alice@example.com")).doesNotThrowAnyException();
    }

    @Test
    void check_capsEachDayAndResetsAfter24Hours() {
        for (int i = 0; i < AiRateLimiter.PER_DAY; i++) {
            limiter.check("alice@example.com");
            clock.advance(Duration.ofMinutes(1));
        }

        assertThatThrownBy(() -> limiter.check("alice@example.com"))
                .isInstanceOf(AiRateLimitedException.class)
                .hasMessageContaining("today's limit");

        clock.advance(Duration.ofDays(1));
        assertThatCode(() -> limiter.check("alice@example.com")).doesNotThrowAnyException();
    }

    @Test
    void check_countsEachUserSeparately() {
        for (int i = 0; i < AiRateLimiter.PER_MINUTE; i++) {
            limiter.check("alice@example.com");
        }

        assertThatCode(() -> limiter.check("bob@example.com")).doesNotThrowAnyException();
    }
}
