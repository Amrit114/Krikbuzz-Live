package com.krikbuzz.backend.user.repository;

import com.krikbuzz.backend.user.entity.Role;
import com.krikbuzz.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByGoogleSubject(String googleSubject);
    boolean existsByEmail(String email);
    boolean existsByRole(Role role);
    long countByRole(Role role);
}
