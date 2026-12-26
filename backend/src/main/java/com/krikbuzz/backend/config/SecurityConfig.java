package com.krikbuzz.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:3000}")
    private String allowedOrigins;

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authoritiesConverter = new JwtGrantedAuthoritiesConverter();
        authoritiesConverter.setAuthoritiesClaimName("roles");
        authoritiesConverter.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);
        return converter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();
        config.setAllowedOriginPatterns(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With"));
        config.setExposedHeaders(List.of("Retry-After"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter,
            CorsConfigurationSource corsConfigurationSource) throws Exception {

        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .csrf(AbstractHttpConfigurer::disable)
                .headers(headers -> headers
                        .frameOptions(frame -> frame.deny())
                        .contentTypeOptions(org.springframework.security.config.Customizer.withDefaults())
                        .referrerPolicy(ref -> ref.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                )
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Public auth & health & WebSocket handshake
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/signup", "/api/auth/login", "/api/auth/google").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/change-password").hasAnyRole("FAN", "ADMIN")
                        .requestMatchers("/api/health", "/actuator/health", "/actuator/info", "/ws", "/ws/**").permitAll()

                        // Private user GET endpoints under /api/matches MUST be matched BEFORE permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/matches/*/predictions/me").hasAnyRole("FAN", "ADMIN")

                        // Public read endpoints
                        .requestMatchers(HttpMethod.GET,
                                "/api/teams", "/api/teams/**",
                                "/api/players", "/api/players/**",
                                "/api/matches", "/api/matches/**",
                                "/api/innings/**",
                                "/api/history/**",
                                "/api/analytics/**",
                                "/api/arena/leaderboard",
                                "/api/ai-review/viewpoints/match/**"
                        ).permitAll()

                        // Authenticated FAN/ADMIN interactive endpoints (must come BEFORE admin wildcard on /api/matches/**)
                        .requestMatchers(HttpMethod.POST,
                                "/api/matches/*/predictions",
                                "/api/matches/*/chat",
                                "/api/matches/*/ask"
                        ).hasAnyRole("FAN", "ADMIN")

                        // Authenticated user prediction reads & AI review workspace & viewpoints & Cricket Arena
                        .requestMatchers(
                                "/api/users/me",
                                "/api/users/me/**",
                                "/api/ai-review/**",
                                "/api/arena/**",
                                "/api/fan/**"
                        ).hasAnyRole("FAN", "ADMIN")

                        // Admin-only simulation, catalog, and operations
                        .requestMatchers(HttpMethod.POST, "/api/matches/*/simulate", "/api/matches/*/simulate/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/teams", "/api/teams/**", "/api/players", "/api/players/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/teams", "/api/teams/**", "/api/players", "/api/players/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/matches", "/api/matches/*/innings", "/api/innings/*/balls").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/matches", "/api/matches/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/matches/**", "/api/innings/**").hasRole("ADMIN")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter))
                );

        return http.build();
    }
}
