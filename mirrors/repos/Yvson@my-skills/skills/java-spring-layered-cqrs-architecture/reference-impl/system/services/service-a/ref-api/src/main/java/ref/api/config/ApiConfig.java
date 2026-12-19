package ref.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.ProblemDetail;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import ref.application.shared.Errors;
import ref.domain.DomainException;
import ref.domain.port.Ports;

import java.util.UUID;

/** API-module wiring ONLY (SKILL.md §4.2/§4.5): security, advice, current-user adapter. */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class ApiConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**").permitAll()
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/v1/posts/feed").permitAll()
                        .anyRequest().authenticated())
                .oauth2ResourceServer(o -> o.jwt(jwt -> jwt.decoder(jwtDecoder())))
                .build();
    }

    @Bean
    JwtDecoder jwtDecoder() {
        // Production: NimbusJwtDecoder.withIssuerLocation(issuer from config/env) (§13.5).
        // Reference impl: symmetric HMAC decoder so tests run without an external IdP.
        // Replace with issuer discovery + audience validation in real deployments.
        var secret = System.getenv().getOrDefault("ISSUER_SIGNING_KEY", "ref-test-signing-key-change-me-32chars");
        var key = new javax.crypto.spec.SecretKeySpec(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA256");
        return NimbusJwtDecoder.withSecretKey(key).build();
    }

    @Bean
    Ports.CurrentUserPort currentUserPort() {
        return new Ports.CurrentUserPort() {
            @Override public UUID userId() {
                var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
                if (auth == null) throw new IllegalStateException("No authentication in context.");
                return UUID.fromString(auth.getName());
            }
            @Override public boolean hasRole(String role) {
                var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
                return auth != null && auth.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equals("ROLE_" + role) || a.getAuthority().equals(role));
            }
        };
    }

    /** Translates exceptions to ProblemDetail once (SKILL.md §7). */
    @RestControllerAdvice
    public static class GlobalAdvice extends ResponseEntityExceptionHandler {

        @ExceptionHandler(Errors.EntityNotFoundException.class)
        ProblemDetail notFound(Errors.EntityNotFoundException ex) {
            var problem = ProblemDetail.forStatus(404);
            problem.setTitle(ex.getMessage());
            return problem;
        }

        @ExceptionHandler(DomainException.class)
        ProblemDetail domain(DomainException ex) {
            var problem = ProblemDetail.forStatus(400);
            problem.setTitle(ex.getMessage());
            return problem;
        }
    }
}
