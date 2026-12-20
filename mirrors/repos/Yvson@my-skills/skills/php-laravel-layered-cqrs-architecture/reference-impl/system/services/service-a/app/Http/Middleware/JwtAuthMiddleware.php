<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domain\Port\CurrentUserPort;
use Closure;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** CurrentUserPort adapter over JWT claims (SKILL.md §4.4/§7). */
final class JwtCurrentUser implements CurrentUserPort
{
    /** @param list<string> $roles */
    public function __construct(
        private readonly string $userId,
        private readonly array $roles,
    ) {
    }

    public function userId(): string
    {
        return $this->userId;
    }

    public function hasRole(string $role): bool
    {
        return in_array($role, $this->roles, true);
    }
}

/** JWT bearer middleware (SKILL.md §7): rejects unauthenticated requests. */
final class JwtAuthMiddleware
{
    public function handle(Request $request, Closure $next, bool $optional = false): Response
    {
        $secret = env('JWT_SECRET_KEY', env('ISSUER_SIGNING_KEY', 'dev-only-change-me'));
        $header = $request->header('Authorization', '');
        $user = null;
        if (str_starts_with($header, 'Bearer ')) {
            try {
                $claims = (array) JWT::decode(substr($header, 7), new Key($secret, 'HS256'));
                $roles = $claims['groups'] ?? $claims['roles'] ?? [];
                $user = new JwtCurrentUser((string) ($claims['sub'] ?? ''), array_values(array_map('strval', (array) $roles)));
            } catch (\Throwable) {
                $user = null;
            }
        }
        if ($user === null && !$optional) {
            return response()->json([
                'title' => 'Unauthorized',
                'status' => 401,
                'detail' => 'missing or invalid bearer token',
            ], 401);
        }
        $request->attributes->set('currentUser', $user ?? new JwtCurrentUser('00000000-0000-0000-0000-000000000000', []));
        return $next($request);
    }
}
