package com.krikbuzz.backend.user.service;

import com.krikbuzz.backend.user.entity.UserAchievement;
import com.krikbuzz.backend.user.repository.UserAchievementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AchievementService {

    private final UserAchievementRepository repo;

    public AchievementService(UserAchievementRepository repo) {
        this.repo = repo;
    }

    @Transactional
    public void unlock(Long userId, String code, String title, String description) {
        if (userId == null || repo.existsByUserIdAndCode(userId, code)) {
            return;
        }
        UserAchievement a = new UserAchievement();
        a.setUserId(userId);
        a.setCode(code);
        a.setTitle(title);
        a.setDescription(description);
        repo.save(a);
    }

    @Transactional(readOnly = true)
    public List<UserAchievement> getUserAchievements(Long userId) {
        return repo.findByUserIdOrderByUnlockedAtDesc(userId);
    }
}
