//! Per-service OpenTelemetry wiring (§13.6) — Rust/Axum idiom.
//! Crates: opentelemetry, opentelemetry_sdk, opentelemetry-otlp, tower-http trace layer.
//! Wire in the API composition root (`build_app`), never in domain/application (§4).
//!
//! CorrelationId propagation (§10): read `X-Correlation-Id` in middleware, store
//! it in request extensions; outbox relay (§10.2) and consumers (§10.3) parent
//! their spans to the stored correlationId. Log EventId + CorrelationId.

use axum::http::Request;
use opentelemetry::trace::TracerProvider as _;
use opentelemetry_otlp::WithExportConfig;
use opentelemetry_sdk::trace::SdkTracerProvider;
use tower_http::trace::{DefaultMakeSpan, DefaultOnRequest, TraceLayer};
use tracing::Span;

/// Initializes the global tracer provider.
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
    Ok(provider)
}

/// Axum trace layer for HTTP spans (add in `build_app`, §4.2).
pub fn trace_layer() -> TraceLayer<axum::http::request::Parts> {
    TraceLayer::new_for_http()
        .make_span_with(DefaultMakeSpan::new().include_headers(true))
        .on_request(DefaultOnRequest::new().level(tracing::Level::INFO))
}

/// Starts a handler span tagged with the correlation id (§10).
pub fn handler_span(correlation_id: &str) -> opentelemetry::trace::Span {
    use opentelemetry::trace::Tracer as _;
    let tracer = opentelemetry::global::tracer("ref.handlers");
    let mut span = tracer.start("handler");
    span.set_attribute(opentelemetry::KeyValue::new("correlation_id", correlation_id.to_string()));
    span
}

/// Extracts the correlation id from request headers (§10).
pub fn correlation_id_from_request<T>(req: &Request<T>) -> String {
    req.headers()
        .get("x-correlation-id")
        .and_then(|v| v.to_str().ok())
        .unwrap_or_default()
        .to_string()
}
