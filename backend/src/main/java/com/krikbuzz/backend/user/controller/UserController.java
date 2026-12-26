package com.krikbuzz.backend.user.controller;

import com.krikbuzz.backend.auth.dto.UserProfileResponse;
import com.krikbuzz.backend.user.entity.UserAchievement;
import com.krikbuzz.backend.user.service.AchievementService;
import com.krikbuzz.backend.user.service.UserService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final AchievementService achievementService;

    public UserController(UserService userService, AchievementService achievementService) {
        this.userService = userService;
        this.achievementService = achievementService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getCurrentUser(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(userService.getProfile(jwt.getSubject()));
    }

    @GetMapping("/me/achievements")
    public ResponseEntity<List<UserAchievement>> getMyAchievements(@AuthenticationPrincipal Jwt jwt) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        return ResponseEntity.ok(achievementService.getUserAchievements(userId));
    }
}
