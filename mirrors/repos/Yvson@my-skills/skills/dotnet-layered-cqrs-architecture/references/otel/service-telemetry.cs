// Per-service OpenTelemetry wiring (§13.6). Add to the Application layer's
// ServiceExtensions (ConfigureApplication) — never to Program/Startup directly (§4).
// Packages: OpenTelemetry.Extensions.Hosting, OpenTelemetry.Instrumentation.AspNetCore,
// OpenTelemetry.Instrumentation.EntityFrameworkCore, OpenTelemetry.Instrumentation.Http,
// (broker client instrumentation: MassTransit OpenTelemetry integration or manual Activity).

using System.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using OpenTelemetry;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

public static class TelemetryExtensions
{
    public static IServiceCollection AddServiceTelemetry(
        this IServiceCollection services, IConfiguration configuration, string serviceName)
    {
        var otlpEndpoint = configuration["Observability:OtlpEndpoint"] ?? "http://otel-collector:4317";

        services.AddOpenTelemetry()
            .ConfigureResource(r => r.AddService(serviceName: serviceName))
            .WithTracing(t => t
                .AddAspNetCoreInstrumentation()
                .AddEntityFrameworkCoreInstrumentation()
                .AddHttpClientInstrumentation()
                .AddSource(serviceName) // custom Activities (handlers, relay, consumers)
                .AddOtlpExporter(o => o.Endpoint = new Uri(otlpEndpoint)))
            .WithMetrics(m => m
                .AddAspNetCoreInstrumentation()
                .AddHttpClientInstrumentation()
                .AddRuntimeInstrumentation()
                .AddOtlpExporter(o => o.Endpoint = new Uri(otlpEndpoint)));

        return services;
    }
}

// CorrelationId propagation (§10): start an Activity per request/message and stamp it.
// - HTTP: AspNetCore instrumentation creates the server span; read X-Correlation-Id
//   header in middleware and set Activity.Current.TraceId / baggage.
// - MediatR handlers: wrap with a custom Activity named after the request type.
// - Outbox relay (§10.2): parent the publish span to the stored CorrelationId.
// - Consumers (§10.3): start span from message headers; log EventId + CorrelationId.
public static class CorrelationActivity
{
    public static readonly ActivitySource Source = new("MyService.Handlers");

    public static Activity? StartHandlerActivity(string requestName, Guid correlationId)
    {
        var activity = Source.StartActivity(requestName);
        activity?.SetTag("correlation_id", correlationId);
        return activity;
    }
}
