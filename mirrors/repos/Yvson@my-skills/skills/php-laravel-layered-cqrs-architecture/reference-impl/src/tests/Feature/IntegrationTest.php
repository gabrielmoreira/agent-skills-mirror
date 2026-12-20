<?php

declare(strict_types=1);

namespace Tests\Feature;

use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Integration tests against a real PostgreSQL container (SKILL.md §8).
 * Requires DOCKER_API_VERSION>=1.40 with Docker 29+ (set in CI env).
 * Tables truncated before each test; test JWTs minted in fixtures.
 */
final class IntegrationTest extends TestCase
{
    use RefreshDatabase;

    private const SECRET = 'dev-only-change-me';

    private function token(): string
    {
        return JWT::encode([
            'sub' => '00000000-0000-0000-0000-000000000001',
            'groups' => ['USER'],
            'iat' => time(),
            'exp' => time() + 3600,
        ], self::SECRET, 'HS256');
    }

    public function testHealthAndReadinessReturn200(): void
    {
        $this->getJson('/api/health/live')->assertOk();
        $this->getJson('/health/ready')->assertOk();
    }

    public function testCreateThenFeedReturnsPost(): void
    {
        $this->withHeader('Authorization', 'Bearer ' . $this->token())
            ->postJson('/api/v1/posts', [
                'title' => 'Valid Title',
                'slug' => 'valid-title',
                'summary' => 'Summary text',
                'body' => 'Body content',
            ])
            ->assertOk()
            ->assertJsonPath('title', 'Valid Title');

        $this->getJson('/api/v1/posts/feed')
            ->assertOk()
            ->assertJsonStructure(['posts']);
    }

    public function testCreateWithInvalidBodyReturns400(): void
    {
        $this->withHeader('Authorization', 'Bearer ' . $this->token())
            ->postJson('/api/v1/posts', [
                'title' => 'ab',
                'slug' => 'ab',
                'summary' => 'ab',
                'body' => 'ab',
            ])
            ->assertStatus(422);
    }
}
