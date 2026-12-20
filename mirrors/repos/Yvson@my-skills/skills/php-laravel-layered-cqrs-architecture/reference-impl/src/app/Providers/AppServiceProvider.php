<?php

declare(strict_types=1);

namespace App\Providers;

use App\Application\Post\EventBus;
use App\Application\Post\PostHandlers;
use App\Domain\Port\CurrentUserPort;
use App\Domain\Port\PostRepository;
use App\Domain\Port\UnitOfWork;
use App\Http\Middleware\JwtCurrentUser;
use App\Persistence\EloquentPostRepository;
use App\Persistence\EloquentUnitOfWork;
use Illuminate\Http\Request;
use Illuminate\Support\ServiceProvider;

/**
 * Bindings ONLY (SKILL.md §4.2/§4.5): domain ports → Persistence adapters,
 * application handlers. No business logic, no route registration here.
 */
final class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(PostRepository::class, EloquentPostRepository::class);
        $this->app->bind(UnitOfWork::class, EloquentUnitOfWork::class);
        $this->app->singleton(EventBus::class, fn () => new EventBus());

        // CurrentUserPort is request-scoped: resolved from the JWT middleware
        // attribute. Fallback anonymous user for optional-auth endpoints.
        $this->app->bind(CurrentUserPort::class, function ($app) {
            $request = $app->make(Request::class);
            $user = $request->attributes->get('currentUser');
            return $user instanceof CurrentUserPort
                ? $user
                : new JwtCurrentUser('00000000-0000-0000-0000-000000000000', []);
        });

        $this->app->bind(PostHandlers::class, function ($app) {
            return new PostHandlers(
                $app->make(PostRepository::class),
                $app->make(UnitOfWork::class),
                $app->make(CurrentUserPort::class),
                $app->make(EventBus::class),
            );
        });
    }

    public function boot(): void
    {
    }
}
