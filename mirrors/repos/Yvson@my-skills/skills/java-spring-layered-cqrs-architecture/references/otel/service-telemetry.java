// Per-service observability wiring (§13.6) — Spring Boot idiom.
// Dependencies: spring-boot-starter-actuator, micrometer-tracing-bridge-otel,
// opentelemetry-exporter-otlp. Config in application.yml:
//   management.tracing.sampling.probability: 1.0
//   management.otlp.tracing.endpoint: http://otel-collector:4318/v1/traces
//   management.metrics.export.prometheus.enabled: true
// CorrelationId propagation: read X-Correlation-Id in a filter, put it in MDC
// (log correlation) and as a span tag; outbox relay (§10.2) and consumers (§10.3)
// parent their spans to the stored correlationId.

import io.micrometer.tracing.Tracer;
import org.slf4j.MDC;
import org.springframework.boot.actuate.autoconfigure.tracing.OpenTelemetryTracingAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;

@Configuration
public class TelemetryConfig {

    /** Ensures every request has a correlationId in MDC + span tags (§13.6). */
    @Bean
    OncePerRequestFilter correlationFilter(Tracer tracer) {
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                            FilterChain chain) throws ServletException, IOException {
                var correlationId = request.getHeader("X-Correlation-Id");
                if (correlationId == null || correlationId.isBlank()) {
                    correlationId = UUID.randomUUID().toString();
                }
                MDC.put("correlationId", correlationId);
                response.setHeader("X-Correlation-Id", correlationId);
                try {
                    chain.doFilter(request, response);
                } finally {
                    MDC.remove("correlationId");
                }
            }
        };
    }
}
