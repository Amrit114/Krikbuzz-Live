package com.krikbuzz.backend.config;

import com.krikbuzz.backend.user.entity.Role;
import com.krikbuzz.backend.user.entity.User;
import com.krikbuzz.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Provisions EXACTLY ONE administrator account when explicitly enabled via env vars.
 * Never logs the plaintext password, never hardcodes credentials, and refuses to create a second ADMIN.
 */
@Component
@Order(1)
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final boolean enabled;
    private final String adminEmail;
    private final String initialPassword;
    private final String adminName;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminBootstrapRunner(
            @Value("${app.admin.bootstrap-enabled:false}") boolean enabled,
            @Value("${app.admin.email:}") String adminEmail,
            @Value("${app.admin.initial-password:}") String initialPassword,
            @Value("${app.admin.name:Krikbuzz Admin}") String adminName,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.enabled = enabled;
        this.adminEmail = adminEmail == null ? "" : adminEmail.trim().toLowerCase();
        this.initialPassword = initialPassword == null ? "" : initialPassword;
        this.adminName = (adminName == null || adminName.isBlank()) ? "Krikbuzz Admin" : adminName.trim();
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled) {
            return;
        }
        if (userRepository.existsByRole(Role.ADMIN)) {
            log.info("Admin bootstrap skipped: an ADMIN account already exists (single-admin policy enforced).");
            return;
        }
        if (adminEmail.isBlank() || initialPassword.length() < 12) {
            log.error("Admin bootstrap aborted: ADMIN_EMAIL must be set and ADMIN_INITIAL_PASSWORD must be at least 12 characters.");
            return;
        }
        if (userRepository.existsByEmail(adminEmail)) {
            log.error("Admin bootstrap aborted: email {} is already registered to a non-admin account.", adminEmail);
            return;
        }

        User admin = new User();
        admin.setDisplayName(adminName);
        admin.setEmail(adminEmail);
        admin.setPasswordHash(passwordEncoder.encode(initialPassword));
        admin.setRole(Role.ADMIN);
        admin.setAuthProvider("LOCAL");
        admin.setEmailVerified(true);
        admin.setMustChangePassword(true);
        admin.setEnabled(true);
        userRepository.save(admin);

        log.info("Single initial ADMIN account provisioned for {}. Password change required on first login.", adminEmail);
    }
}
