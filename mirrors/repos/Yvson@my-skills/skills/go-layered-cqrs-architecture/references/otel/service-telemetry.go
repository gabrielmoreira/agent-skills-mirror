// Per-service OpenTelemetry wiring (§13.6) — Go idiom.
// Packages: go.opentelemetry.io/otel, go.opentelemetry.io/otel/sdk,
// go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp,
// go.opentelemetry.io/contrib/instrumentation/database/sql/otelsql.
// Wire in the API composition root (NewApp), never in domain/application (§4).
//
// CorrelationId propagation (§10): read X-Correlation-Id in middleware, store
// it in context; outbox relay (§10.2) and consumers (§10.3) parent their spans
// to the stored correlationId. Log EventId + CorrelationId on every consume.

package api

import (
	"context"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.26.0"
)

// InitTelemetry configures the global tracer provider for the service.
func InitTelemetry(ctx context.Context, serviceName, endpoint string) (func(context.Context) error, error) {
	exp, err := otlptracegrpc.New(ctx, otlptracegrpc.WithInsecure(), otlptracegrpc.WithEndpoint(endpoint))
	if err != nil {
		return nil, err
	}
	res, err := resource.New(ctx, resource.WithAttributes(
		semconv.ServiceNameKey.String(serviceName),
	))
	if err != nil {
		return nil, err
	}
	tp := sdktrace.NewTracerProvider(
		sdktrace.WithBatcher(exp),
		sdktrace.WithResource(res),
	)
	otel.SetTracerProvider(tp)
	return tp.Shutdown, nil
}

// CorrelationIDFromContext extracts the correlation id stored by middleware.
func CorrelationIDFromContext(ctx context.Context) string {
	if v, ok := ctx.Value(correlationKey{}).(string); ok {
		return v
	}
	return ""
}

type correlationKey struct{}

// WithCorrelationID stores the correlation id in context.
func WithCorrelationID(ctx context.Context, id string) context.Context {
	return context.WithValue(ctx, correlationKey{}, id)
}

// StartHandlerSpan starts a span for a use-case handler (§10).
func StartHandlerSpan(ctx context.Context, name, correlationID string) (context.Context, func()) {
	tracer := otel.Tracer("ref.handlers")
	ctx, span := tracer.Start(ctx, name)
	span.SetAttributes(attribute.String("correlation_id", correlationID))
	return ctx, func() { span.End() }
}
