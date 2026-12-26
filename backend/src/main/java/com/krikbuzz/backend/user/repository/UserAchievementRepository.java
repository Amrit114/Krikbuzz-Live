package com.krikbuzz.backend.user.repository;

import com.krikbuzz.backend.user.entity.UserAchievement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserAchievementRepository extends JpaRepository<UserAchievement, Long> {
    List<UserAchievement> findByUserIdOrderByUnlockedAtDesc(Long userId);
    boolean existsByUserIdAndCode(Long userId, String code);
}
