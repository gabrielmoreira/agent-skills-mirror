package ref.api.config

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.http.ProblemDetail
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder
import org.springframework.security.web.SecurityFilterChain
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler
import ref.application.shared.EntityNotFoundException
import ref.domain.DomainException
import ref.domain.port.CurrentUserPort
import java.nio.charset.StandardCharsets
import java.util.UUID
import javax.crypto.spec.SecretKeySpec

/** API-module wiring ONLY (SKILL.md §4.2/§4.5): security, advice, current-user adapter. */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
class ApiConfig {

    @Bean
    fun filterChain(http: HttpSecurity): SecurityFilterChain =
        http
            .csrf { it.disable() }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests {
                it.requestMatchers("/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**").permitAll()
                it.requestMatchers(HttpMethod.GET, "/api/v1/posts/feed").permitAll()
                it.anyRequest().authenticated()
            }
            .oauth2ResourceServer { it.jwt { jwt -> jwt.decoder(jwtDecoder()) } }
            .build()

    @Bean
    fun jwtDecoder(): JwtDecoder {
        // Production: NimbusJwtDecoder.withIssuerLocation(issuer from config/env) (§13.5).
        // Reference impl: symmetric HMAC decoder so tests run without an external IdP.
        val secret = System.getenv("ISSUER_SIGNING_KEY") ?: "ref-test-signing-key-change-me-32chars"
        val key = SecretKeySpec(secret.toByteArray(StandardCharsets.UTF_8), "HmacSHA256")
        return NimbusJwtDecoder.withSecretKey(key).build()
    }

    @Bean
    fun currentUserPort(): CurrentUserPort = object : CurrentUserPort {
        override fun userId(): UUID {
            val auth = SecurityContextHolder.getContext().authentication
                ?: throw IllegalStateException("No authentication in context.")
            return UUID.fromString(auth.name)
        }

        override fun hasRole(role: String): Boolean {
            val auth = SecurityContextHolder.getContext().authentication ?: return false
            return auth.authorities.any { it.authority == "ROLE_$role" || it.authority == role }
        }
    }

    /** Translates exceptions to ProblemDetail once (SKILL.md §7). */
    @RestControllerAdvice
    class GlobalAdvice : ResponseEntityExceptionHandler() {

        @ExceptionHandler(EntityNotFoundException::class)
        fun notFound(ex: EntityNotFoundException): ProblemDetail =
            ProblemDetail.forStatus(404).apply { title = ex.message }

        @ExceptionHandler(DomainException::class)
        fun domain(ex: DomainException): ProblemDetail =
            ProblemDetail.forStatus(400).apply { title = ex.message }
    }
}
