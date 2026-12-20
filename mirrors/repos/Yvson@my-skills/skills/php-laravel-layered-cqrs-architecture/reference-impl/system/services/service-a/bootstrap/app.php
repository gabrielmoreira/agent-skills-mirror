<?php

declare(strict_types=1);

use App\Application\Shared\EntityNotFoundException;
use App\Domain\DomainException;
use App\Http\Middleware\JwtAuthMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

/**
 * Bootstrap ONLY (SKILL.md §4.1): process bootstrap — routing, middleware,
 * exception translation. No business logic, no repository access here.
 */
return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/health/ready',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->alias([
            'jwt' => JwtAuthMiddleware::class,
            'jwt.optional' => JwtAuthMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Problem JSON translation once (SKILL.md §7): RFC 7807.
        $exceptions->render(function (EntityNotFoundException $e, Request $request) {
            return response()->json([
                'title' => 'Not Found',
                'status' => 404,
                'detail' => $e->getMessage(),
            ], 404);
        });
        $exceptions->render(function (DomainException $e, Request $request) {
            return response()->json([
                'title' => 'Bad Request',
                'status' => 400,
                'detail' => $e->getMessage(),
            ], 400);
        });
    })
    ->create();
