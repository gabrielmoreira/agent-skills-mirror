<?php

declare(strict_types=1);

use App\Http\Controllers\PostsController;
use Illuminate\Support\Facades\Route;

/** Route definitions (SKILL.md §4.4): thin — guards + controller delegation only. */
/** Note: Laravel auto-prefixes this file with /api, so paths are relative. */
Route::get('/health/live', fn () => response()->json(['status' => 'ok']));

Route::middleware('jwt.optional:true')->group(function () {
    Route::get('/v1/posts/feed', [PostsController::class, 'getFeed']);
});

Route::middleware('jwt')->group(function () {
    Route::get('/v1/posts', [PostsController::class, 'getAll']);
    Route::post('/v1/posts', [PostsController::class, 'create']);
    Route::post('/v1/posts/{id}/publish', [PostsController::class, 'publish']);
});
