// Per-service OpenTelemetry wiring (§13.6) — TypeScript/NestJS idiom.
// Packages: @opentelemetry/api, @opentelemetry/sdk-node, @opentelemetry/auto-instrumentations-node.
// Wire in the API composition root (main.ts bootstrap), never in domain/application (§4).
//
// CorrelationId propagation (§10): read X-Correlation-Id in middleware, store
// it in AsyncLocalStorage; outbox relay (§10.2) and consumers (§10.3) parent
// their spans to the stored correlationId. Log EventId + CorrelationId.

import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-grpc";
import { trace } from "@opentelemetry/api";

/** Initializes the NodeSDK tracer for the service. Call once at bootstrap (§4.1). */
export function initTelemetry(serviceName: string, endpoint = "http://otel-collector:4317"): NodeSDK {
  const sdk = new NodeSDK({
    serviceName,
    traceExporter: new OTLPTraceExporter({ url: endpoint }),
    instrumentations: [getNodeAutoInstrumentations()],
  });
  sdk.start();
  return sdk;
}

const tracer = trace.getTracer("ref.handlers");

/** Starts a handler span tagged with the correlation id (§10). */
export function startHandlerSpan<T>(name: string, correlationId: string, fn: () => Promise<T>): Promise<T> {
  return tracer.startActiveSpan(name, (span) => {
    span.setAttribute("correlation_id", correlationId);
    return fn().finally(() => span.end());
  });
}
