<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Initial schema (SKILL.md §3 Persistence): explicit types, migration-owned. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('title', 255);
            $table->string('slug', 255);
            $table->text('summary');
            $table->text('body');
            $table->string('status', 32);
            $table->uuid('author_id');
            $table->timestampTz('created_at');
            $table->timestampTz('updated_at')->nullable();
            $table->index(['author_id', 'status'], 'ix_posts_author_status');
            $table->index('status', 'ix_posts_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('posts');
    }
};
