<?php

declare(strict_types=1);

/**
 * Per-service OpenTelemetry wiring (§13.6) — PHP/Laravel idiom.
 * Packages: open-telemetry/opentelemetry-auto-php (or manual SDK), psr/log.
 * Wire in the API composition root (AppServiceProvider), never in Domain/Application (§4).
 *
 * CorrelationId propagation (§10): read X-Correlation-Id in middleware, store
 * it in the request attributes; outbox relay (§10.2) and consumers (§10.3)
 * parent their spans to the stored correlationId. Log EventId + CorrelationId.
 */

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use OpenTelemetry\API\Trace\TracerInterface;
use Symfony\Component\HttpFoundation\Response;

/** Ensures every request has a correlationId span tag (§13.6). */
final class CorrelationIdMiddleware
{
    public function __construct(private readonly TracerInterface $tracer)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $correlationId = $request->header('X-Correlation-Id') ?? self::uuid();
        $request->attributes->set('correlationId', $correlationId);

        $span = $this->tracer->spanBuilder('http.request')->startSpan();
        $span->setAttribute('correlation_id', $correlationId);
        try {
            return $next($request);
        } finally {
            $span->end();
        }
    }

    private static function uuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr(ord($data[6]) & 0x0f | 0x40);
        $data[8] = chr(ord($data[8]) & 0x3f | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }
}
