package com.example.tripplanner.service;

import com.example.tripplanner.dto.AiBudgetRequest;
import com.example.tripplanner.dto.AiBudgetResponse;
import com.example.tripplanner.dto.AiItineraryRequest;
import com.example.tripplanner.dto.AiItineraryResponse;
import com.example.tripplanner.dto.AiRecommendationsRequest;
import com.example.tripplanner.dto.AiSuggestedItem;
import com.example.tripplanner.exception.AiUnavailableException;
import com.example.tripplanner.exception.InvalidTripDatesException;
import com.example.tripplanner.exception.TripEndedException;
import com.example.tripplanner.model.Trip;
import com.example.tripplanner.model.TripItem;
import com.example.tripplanner.repository.TripItemRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AiPlannerServiceTest {

    private static final ObjectMapper JSON = JsonMapper.builder().build();

    @Mock
    private GeminiClient geminiClient;

    @Mock
    private TripItemRepository tripItemRepository;

    @InjectMocks
    private AiPlannerService aiPlannerService;

    @Test
    void draftItinerary_keepsOnlyUsableItemsAndCleansThemUp() {
        Trip trip = trip(LocalDate.of(2099, 3, 1), LocalDate.of(2099, 3, 3));
        when(geminiClient.generateJson(anyString(), anyString(), any())).thenReturn(json("""
                {"summary": "Three easy days.", "items": [
                  {"title": "Senso-ji", "itemType": "Attraction", "location": "Asakusa",
                   "itemDate": "2099-03-01", "itemTime": "09:00", "durationMinutes": 5,
                   "estimatedCost": -3, "notes": "Go early.", "wikipediaTitle": "Sensō-ji"},
                  {"title": "Sushi breakfast", "itemType": "Brunch", "location": "Toyosu",
                   "itemDate": "2099-03-02", "itemTime": "7am", "durationMinutes": 90,
                   "estimatedCost": 45.678, "notes": "", "wikipediaTitle": " "},
                  {"title": "Outside the trip", "itemType": "Attraction", "location": "x",
                   "itemDate": "2099-03-09", "itemTime": "10:00", "estimatedCost": 0, "notes": ""},
                  {"title": "Bad date", "itemType": "Attraction", "location": "x",
                   "itemDate": "soon", "itemTime": "10:00", "estimatedCost": 0, "notes": ""},
                  {"title": "  ", "itemType": "Attraction", "location": "x",
                   "itemDate": "2099-03-01", "itemTime": "10:00", "estimatedCost": 0, "notes": ""}
                ]}"""));

        AiItineraryResponse response = aiPlannerService.draftItinerary(
                trip, new AiItineraryRequest("temples", "RELAXED", "MID"));

        assertThat(response.summary()).isEqualTo("Three easy days.");
        assertThat(response.currency()).isEqualTo("AUD");
        assertThat(response.items()).extracting(AiSuggestedItem::title)
                .containsExactly("Senso-ji", "Sushi breakfast");

        AiSuggestedItem first = response.items().get(0);
        assertThat(first.itemTime()).isEqualTo(LocalTime.of(9, 0));
        assertThat(first.durationMinutes()).isEqualTo(15);
        assertThat(first.estimatedCost()).isEqualByComparingTo("0.00");
        assertThat(first.wikipediaTitle()).isEqualTo("Sensō-ji");

        AiSuggestedItem second = response.items().get(1);
        assertThat(second.itemType()).isEqualTo("Activity");
        assertThat(second.itemTime()).isNull();
        assertThat(second.estimatedCost()).isEqualByComparingTo("45.68");
        assertThat(second.notes()).isNull();
        assertThat(second.wikipediaTitle()).isNull();
    }

    @Test
    void recommend_returnsUnscheduledPlacesWithClippedText() {
        Trip trip = trip(LocalDate.of(2099, 3, 1), LocalDate.of(2099, 3, 3));
        String longTitle = "A".repeat(300);
        when(geminiClient.generateJson(anyString(), anyString(), any())).thenReturn(json("""
                {"places": [{"title": "%s", "itemType": "Food & Drink", "location": "Shibuya",
                  "estimatedCost": 30, "notes": "Famous ramen."}]}""".formatted(longTitle)));

        List<AiSuggestedItem> places = aiPlannerService
                .recommend(trip, new AiRecommendationsRequest("FOOD", null)).places();

        assertThat(places).hasSize(1);
        assertThat(places.get(0).title()).hasSize(255);
        assertThat(places.get(0).itemDate()).isNull();
        assertThat(places.get(0).itemType()).isEqualTo("Food & Drink");
    }

    @Test
    void estimateBudget_calculatesTotalsItselfAndAddsPlannedCosts() {
        Trip trip = trip(LocalDate.of(2099, 3, 1), LocalDate.of(2099, 3, 4));
        when(tripItemRepository.findByTripIdOrderByItemDateAscItemTimeAsc(1L))
                .thenReturn(List.of(item("Museum", "20.50"), item("Free walk", null), item("Dinner", "79.50")));
        when(geminiClient.generateJson(anyString(), anyString(), any())).thenReturn(json("""
                {"accommodation": 100, "food": 60, "transport": 15, "activities": -5,
                 "total": 999999, "tips": ["Get a transit pass.", "", "Eat lunch sets."]}"""));

        AiBudgetResponse budget = aiPlannerService.estimateBudget(trip, new AiBudgetRequest("MID", 2));

        assertThat(budget.days()).isEqualTo(4);
        assertThat(budget.perPersonPerDay().activities()).isEqualByComparingTo("0");
        assertThat(budget.perPersonPerDayTotal()).isEqualByComparingTo("175");
        assertThat(budget.tripTotal()).isEqualByComparingTo("1400"); // 175 x 4 days x 2 people
        assertThat(budget.plannedSoFar()).isEqualByComparingTo("100.00");
        assertThat(budget.tips()).containsExactly("Get a transit pass.", "Eat lunch sets.");
    }

    @Test
    void draftItinerary_whenTripHasEnded_throwsWithoutCallingGemini() {
        Trip trip = trip(LocalDate.of(2000, 1, 1), LocalDate.of(2000, 1, 3));

        assertThatThrownBy(() -> aiPlannerService.draftItinerary(
                trip, new AiItineraryRequest(null, null, null)))
                .isInstanceOf(TripEndedException.class);
        verifyNoInteractions(geminiClient);
    }

    @Test
    void estimateBudget_whenTripHasNoDates_asksForDatesWithoutCallingGemini() {
        Trip trip = trip(null, null);

        assertThatThrownBy(() -> aiPlannerService.estimateBudget(trip, new AiBudgetRequest(null, null)))
                .isInstanceOf(InvalidTripDatesException.class);
        verifyNoInteractions(geminiClient);
    }

    @Test
    void geminiClient_withoutApiKey_isUnavailable() {
        GeminiClient unconfigured = new GeminiClient("", "gemini-3.5-flash", "gemini-3.5-flash-lite", JSON);

        assertThat(unconfigured.isConfigured()).isFalse();
        assertThatThrownBy(() -> unconfigured.generateJson("system", "prompt", java.util.Map.of()))
                .isInstanceOf(AiUnavailableException.class);
    }

    private static Trip trip(LocalDate start, LocalDate end) {
        Trip trip = new Trip();
        trip.setId(1L);
        trip.setName("Tokyo week");
        trip.setDestination("Tokyo, Japan");
        trip.setStartDate(start);
        trip.setEndDate(end);
        return trip;
    }

    private static TripItem item(String title, String cost) {
        TripItem item = new TripItem();
        item.setTitle(title);
        item.setItemDate(LocalDate.of(2099, 3, 1));
        item.setEstimatedCost(cost == null ? null : new BigDecimal(cost));
        return item;
    }

    private static JsonNode json(String text) {
        return JSON.readTree(text);
    }
}
