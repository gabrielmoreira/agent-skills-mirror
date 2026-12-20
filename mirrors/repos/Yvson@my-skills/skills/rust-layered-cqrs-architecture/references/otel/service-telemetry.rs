//! Per-service OpenTelemetry wiring (§13.6) — Rust idiom.
//! Crates: opentelemetry, opentelemetry_sdk, opentelemetry-otlp, tracing-opentelemetry.
//! Wire in the API composition root (`build_app`), never in domain/application (§4).
//!
//! CorrelationId propagation (§10): read `X-Correlation-Id` in middleware, store
//! it in request extensions; outbox relay (§10.2) and consumers (§10.3) parent
//! their spans to the stored correlationId. Log EventId + CorrelationId.

use opentelemetry::trace::TracerProvider as _;
use opentelemetry_otlp::WithExportConfig;
use opentelemetry_sdk::trace::SdkTracerProvider;
use tracing_opentelemetry::OpenTelemetryLayer;
use tracing_subscriber::layer::SubscriberExt;
use tracing_subscriber::util::SubscriberInitExt;

/// Initializes the global tracer provider and tracing subscriber.
pub fn init_telemetry(service_name: &str, endpoint: &str) -> Result<SdkTracerProvider, Box<dyn std::error::Error>> {
    let exporter = opentelemetry_otlp::SpanExporter::builder()
        .with_tonic()
        .with_endpoint(endpoint)
        .with_timeout(std::time::Duration::from_secs(3))
        .build()?;
    let provider = SdkTracerProvider::builder()
        .with_batch_exporter(exporter)
        .with_resource(
            opentelemetry_sdk::Resource::builder()
                .with_service_name(service_name.to_string())
                .build(),
        )
        .build();
    opentelemetry::global::set_tracer_provider(provider.clone());

    let tracer = provider.tracer("ref.handlers");
    let otel_layer = OpenTelemetryLayer::new(tracer);
    tracing_subscriber::registry()
        .with(tracing_subscriber::fmt::layer())
        .with(otel_layer)
        .init();
    Ok(provider)
}

/// Starts a handler span tagged with the correlation id (§10).
pub fn handler_span(correlation_id: &str) -> opentelemetry::trace::Span {
    use opentelemetry::trace::Tracer as _;
    let tracer = opentelemetry::global::tracer("ref.handlers");
    let mut span = tracer.start("handler");
    span.set_attribute(opentelemetry::KeyValue::new("correlation_id", correlation_id.to_string()));
    span
}
