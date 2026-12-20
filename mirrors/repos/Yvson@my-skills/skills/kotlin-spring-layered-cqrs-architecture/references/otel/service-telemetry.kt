// Per-service observability wiring (§13.6) — Kotlin/Spring Boot idiom.
// Dependencies: spring-boot-starter-actuator, micrometer-tracing-bridge-otel,
// opentelemetry-exporter-otlp. Config in application.yml:
//   management.tracing.sampling.probability: 1.0
//   management.otlp.tracing.endpoint: http://otel-collector:4318/v1/traces
//   management.metrics.export.prometheus.enabled: true
// CorrelationId propagation: read X-Correlation-Id in a filter, put it in MDC
// (log correlation) and as a span tag; outbox relay (§10.2) and consumers (§10.3)
// parent their spans to the stored correlationId.

package ref.api.config

import io.micrometer.tracing.Tracer
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.MDC
import org.springframework.context.annotation.Configuration
import org.springframework.web.filter.OncePerRequestFilter
import java.util.UUID

@Configuration
class TelemetryConfig {

    /** Ensures every request has a correlationId in MDC + span tags (§13.6). */
    class CorrelationIdFilter(private val tracer: Tracer) : OncePerRequestFilter() {
        override fun doFilterInternal(
            request: HttpServletRequest,
            response: HttpServletResponse,
            filterChain: FilterChain,
        ) {
            val correlationId = request.getHeader("X-Correlation-Id") ?: UUID.randomUUID().toString()
            MDC.put("correlationId", correlationId)
            tracer.currentSpan()?.tag("correlation_id", correlationId)
            try {
                filterChain.doFilter(request, response)
            } finally {
                MDC.remove("correlationId")
            }
        }
    }
}
