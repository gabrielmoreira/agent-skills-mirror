<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Application\Post\CreatePostCommand;
use App\Application\Post\GetAllPostsQuery;
use App\Application\Post\GetFeedQuery;
use App\Application\Post\PostHandlers;
use App\Application\Post\PublishPostCommand;
use App\Domain\Port\CurrentUserPort;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Thin controller (SKILL.md §4.4): authorize → validate → delegate → JSON. No logic. */
final class PostsController
{
    public function __construct(private readonly PostHandlers $handlers)
    {
    }

    public function getAll(Request $request): JsonResponse
    {
        $result = $this->handlers->getAll(new GetAllPostsQuery());
        return response()->json($result->toArray());
    }

    public function getFeed(Request $request): JsonResponse
    {
        $result = $this->handlers->getFeed(new GetFeedQuery());
        return response()->json($result->toArray());
    }

    public function create(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:255'],
            'slug' => ['required', 'string', 'min:3', 'max:255'],
            'summary' => ['required', 'string', 'min:3'],
            'body' => ['required', 'string', 'min:3'],
        ]);
        $result = $this->handlers->create(new CreatePostCommand(
            $data['title'],
            $data['slug'],
            $data['summary'],
            $data['body'],
        ));
        return response()->json($result->toArray());
    }

    public function publish(Request $request, string $id): JsonResponse
    {
        $result = $this->handlers->publish(new PublishPostCommand($id));
        return response()->json($result->toArray());
    }
}
