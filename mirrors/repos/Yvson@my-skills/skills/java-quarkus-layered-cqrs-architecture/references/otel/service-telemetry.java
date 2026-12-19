// Per-service observability wiring (§13.6) — Quarkus idiom.
// Dependencies (quarkus-smallrye-health, quarkus-opentelemetry, quarkus-micrometer-registry-prometheus).
// Config in application.properties:
//   quarkus.opentelemetry.tracer.enabled=true
//   quarkus.opentelemetry.exporter.otlp.endpoint=http://otel-collector:4317
//   quarkus.micrometer.enabled=true
// CorrelationId propagation: read X-Correlation-Id in a JAX-RS filter, put it in MDC
// (log correlation) and as a span tag; outbox relay (§10.2) and consumers (§10.3)
// parent their spans to the stored correlationId.

import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.ext.Provider;
import org.jboss.logging.MDC;

import java.io.IOException;
import java.util.UUID;

@Provider
@Priority(Priorities.AUTHENTICATION)
public class CorrelationFilter implements ContainerRequestFilter, ContainerResponseFilter {

    @Override
    public void filter(ContainerRequestContext requestContext) {
        var correlationId = requestContext.getHeaderString("X-Correlation-Id");
        if (correlationId == null || correlationId.isBlank()) {
            correlationId = UUID.randomUUID().toString();
        }
        MDC.put("correlationId", correlationId);
        requestContext.setProperty("correlationId", correlationId);
    }

    @Override
    public void filter(ContainerRequestContext requestContext, ContainerResponseContext responseContext) throws IOException {
        var correlationId = (String) requestContext.getProperty("correlationId");
        if (correlationId != null) {
            responseContext.getHeaders().putSingle("X-Correlation-Id", correlationId);
        }
        MDC.remove("correlationId");
    }
}
