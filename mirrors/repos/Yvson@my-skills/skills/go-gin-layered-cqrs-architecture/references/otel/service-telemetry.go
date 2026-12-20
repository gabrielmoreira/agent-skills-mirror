// Per-service OpenTelemetry wiring (§13.6) — Go/Gin idiom.
// Packages: go.opentelemetry.io/otel, go.opentelemetry.io/otel/sdk,
// github.com/gin-gonic/gin (otelgin middleware), gorm.io/gorm tracing plugin.
// Wire in the API composition root (NewRouter), never in domain/application (§4).
//
// CorrelationId propagation (§10): read X-Correlation-Id in middleware, store
// it in context; outbox relay (§10.2) and consumers (§10.3) parent their spans
// to the stored correlationId. Log EventId + CorrelationId on every consume.

package api

import (
	"context"

	"github.com/gin-gonic/gin"
	"go.opentelemetry.io/contrib/instrumentation/github.com/gin-gonic/gin/otelgin"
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

// GinMiddleware returns the otelgin tracing middleware for the router.
func GinMiddleware(serviceName string) gin.HandlerFunc {
	return otelgin.Middleware(serviceName)
}

// StartHandlerSpan starts a span for a use-case handler (§10).
func StartHandlerSpan(ctx context.Context, name, correlationID string) (context.Context, func()) {
	tracer := otel.Tracer("ref.handlers")
	ctx, span := tracer.Start(ctx, name)
	span.SetAttributes(attribute.String("correlation_id", correlationID))
	return ctx, func() { span.End() }
}
