"""Per-service OpenTelemetry wiring (§13.6) — Python/FastAPI idiom.

Packages: opentelemetry-api, opentelemetry-sdk, opentelemetry-instrumentation-fastapi,
opentelemetry-instrumentation-sqlalchemy, opentelemetry-exporter-otlp.
Wire in the API composition root (create_app), never in domain/application (§4).

CorrelationId propagation (§10): read X-Correlation-Id in middleware, store it
in a contextvar; outbox relay (§10.2) and consumers (§10.3) parent their spans
to the stored correlationId. Log EventId + CorrelationId on every consume.
"""

from contextvars import ContextVar

from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

correlation_id_var: ContextVar[str] = ContextVar("correlation_id", default="")

tracer = trace.getTracer("ref.handlers")


def init_telemetry(service_name: str, endpoint: str = "http://otel-collector:4317") -> TracerProvider:
    """Configures the global tracer provider for the service."""
    provider = TracerProvider(resource=Resource.create({"service.name": service_name}))
    provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=endpoint)))
    trace.set_tracer_provider(provider)
    return provider


def instrument_app(app, engine=None) -> None:
    """Adds FastAPI (+ SQLAlchemy) instrumentation. Call in create_app (§4.2)."""
    FastAPIInstrumentor.instrument_app(app)
    if engine is not None:
        SQLAlchemyInstrumentor().instrument(engine=engine)


def start_handler_span(name: str):
    """Context manager starting a handler span tagged with correlation_id (§10)."""
    return tracer.start_as_current_span(name, attributes={"correlation_id": correlation_id_var.get()})
