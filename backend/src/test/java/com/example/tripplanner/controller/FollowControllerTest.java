package com.example.tripplanner.controller;

import com.example.tripplanner.dto.FollowStatsResponse;
import com.example.tripplanner.dto.FriendActivityResponse;
import com.example.tripplanner.dto.UserSummaryResponse;
import com.example.tripplanner.service.FollowService;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(FollowController.class)
@AutoConfigureMockMvc(addFilters = false)
class FollowControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private FollowService followService;

    @Test
    void getFollowers_returns200AndFollowers()
            throws Exception {

        UserSummaryResponse follower = new UserSummaryResponse(
                2L,
                "Reed",
                "reed@test.com",
                "reed");

        when(followService.getFollowers(
                "kyle@test.com"))
                .thenReturn(
                        List.of(follower));

        mockMvc.perform(
                get("/api/follows/followers")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$")
                                .isArray())
                .andExpect(
                        jsonPath("$[0].id")
                                .value(2))
                .andExpect(
                        jsonPath("$[0].name")
                                .value("Reed"))
                .andExpect(
                        jsonPath("$[0].email")
                                .value("reed@test.com"))
                .andExpect(
                        jsonPath("$[0].handle")
                                .value("reed"));

        verify(followService)
                .getFollowers(
                        "kyle@test.com");
    }

    @Test
    void getFollowing_returns200AndFollowing()
            throws Exception {

        UserSummaryResponse following = new UserSummaryResponse(
                3L,
                "Rudy",
                "rudy@test.com",
                "rudy");

        when(followService.getFollowing(
                "kyle@test.com"))
                .thenReturn(
                        List.of(following));

        mockMvc.perform(
                get("/api/follows/following")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$")
                                .isArray())
                .andExpect(
                        jsonPath("$[0].id")
                                .value(3))
                .andExpect(
                        jsonPath("$[0].name")
                                .value("Rudy"))
                .andExpect(
                        jsonPath("$[0].handle")
                                .value("rudy"));

        verify(followService)
                .getFollowing(
                        "kyle@test.com");
    }

    @Test
    void getStats_returns200AndCounts()
            throws Exception {

        FollowStatsResponse response = new FollowStatsResponse(
                4L,
                7L);

        when(followService.getStats(
                "kyle@test.com"))
                .thenReturn(response);

        mockMvc.perform(
                get("/api/follows/stats")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.followers")
                                .value(4))
                .andExpect(
                        jsonPath("$.following")
                                .value(7));

        verify(followService)
                .getStats(
                        "kyle@test.com");
    }

    @Test
    void getActivity_returns200AndActivity()
            throws Exception {

        FriendActivityResponse activity = new FriendActivityResponse(
                10L,
                "Japan Trip",
                "Tokyo",
                2L,
                "Reed",
                LocalDate.of(
                        2026,
                        12,
                        1),
                LocalDate.of(
                        2026,
                        12,
                        5),
                5L);

        when(followService.getFriendActivity(
                "kyle@test.com"))
                .thenReturn(
                        List.of(activity));

        mockMvc.perform(
                get("/api/follows/activity")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$[0].tripId")
                                .value(10))
                .andExpect(
                        jsonPath("$[0].tripName")
                                .value("Japan Trip"))
                .andExpect(
                        jsonPath("$[0].destination")
                                .value("Tokyo"))
                .andExpect(
                        jsonPath("$[0].ownerId")
                                .value(2))
                .andExpect(
                        jsonPath("$[0].durationDays")
                                .value(5));

        verify(followService)
                .getFriendActivity(
                        "kyle@test.com");
    }

    @Test
    void follow_returns200AndFollowedUser()
            throws Exception {

        UserSummaryResponse response = new UserSummaryResponse(
                2L,
                "Reed",
                "reed@test.com",
                "reed");

        when(followService.follow(
                "kyle@test.com",
                2L))
                .thenReturn(response);

        mockMvc.perform(
                post("/api/follows/2")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.id")
                                .value(2))
                .andExpect(
                        jsonPath("$.name")
                                .value("Reed"))
                .andExpect(
                        jsonPath("$.email")
                                .value("reed@test.com"))
                .andExpect(
                        jsonPath("$.handle")
                                .value("reed"));

        verify(followService)
                .follow(
                        "kyle@test.com",
                        2L);
    }

    @Test
    void unfollow_returns204()
            throws Exception {

        mockMvc.perform(
                delete("/api/follows/2")
                        .principal(authentication()))
                .andExpect(
                        status().isNoContent());

        verify(followService)
                .unfollow(
                        "kyle@test.com",
                        2L);
    }

    @Test
    void getFollowers_whenNone_returnsEmptyArray()
            throws Exception {

        when(followService.getFollowers(
                "kyle@test.com"))
                .thenReturn(List.of());

        mockMvc.perform(
                get("/api/follows/followers")
                        .principal(authentication()))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$")
                                .isArray())
                .andExpect(
                        jsonPath("$")
                                .isEmpty());
    }

    private Authentication authentication() {

        return new UsernamePasswordAuthenticationToken(
                "kyle@test.com",
                "password");
    }
}