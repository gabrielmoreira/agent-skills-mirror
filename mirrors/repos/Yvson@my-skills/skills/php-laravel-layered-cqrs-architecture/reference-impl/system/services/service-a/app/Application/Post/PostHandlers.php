<?php

declare(strict_types=1);

namespace App\Application\Post;

use App\Application\Shared\EntityNotFoundException;
use App\Domain\Aggregate\Post;
use App\Domain\Port\CurrentUserPort;
use App\Domain\Port\PostRepository;
use App\Domain\Port\UnitOfWork;
use App\Domain\ValueObject\Slug;
use DateTimeImmutable;

/**
 * Application services (SKILL.md §3/§6): orchestration only.
 * Load-or-create aggregate → invoke behavior → save → commit → publish events.
 */
final class PostHandlers
{
    public function __construct(
        private readonly PostRepository $posts,
        private readonly UnitOfWork $uow,
        private readonly CurrentUserPort $currentUser,
        private readonly EventBus $bus,
        private readonly PostMapper $mapper = new PostMapper(),
        private readonly CreatePostValidator $validator = new CreatePostValidator(),
    ) {
    }

    public function create(CreatePostCommand $cmd): PostResponse
    {
        $this->validator->validate($cmd);
        $post = Post::create(
            $cmd->title,
            Slug::of($cmd->slug),
            $cmd->summary,
            $cmd->body,
            $this->currentUser->userId(),
        );
        $this->posts->save($post);
        $this->uow->commit();
        foreach ($post->domainEvents() as $event) {
            $this->bus->publish($event);
        }
        $post->clearDomainEvents();
        return $this->mapper->toResponse($post);
    }

    public function publish(PublishPostCommand $cmd): PostResponse
    {
        $post = $this->posts->get($cmd->id);
        if ($post === null) {
            throw new EntityNotFoundException("Post {$cmd->id} was not found.");
        }
        $post->publish(new DateTimeImmutable()); // invariant enforced by the aggregate
        $this->posts->save($post);
        $this->uow->commit();
        foreach ($post->domainEvents() as $event) {
            $this->bus->publish($event);
        }
        $post->clearDomainEvents();
        return $this->mapper->toResponse($post);
    }

    public function getAll(GetAllPostsQuery $query): GetAllPostsResponse
    {
        // Visibility rules (SKILL.md §3): Admin=all, authenticated=own.
        $posts = $this->currentUser->hasRole('ADMIN')
            ? $this->posts->listAll()
            : $this->posts->listByAuthor($this->currentUser->userId());
        return new GetAllPostsResponse(array_map(fn (Post $p) => $this->mapper->toResponse($p), $posts));
    }

    public function getFeed(GetFeedQuery $query): GetAllPostsResponse
    {
        $posts = $this->posts->listPublished();
        return new GetAllPostsResponse(array_map(fn (Post $p) => $this->mapper->toResponse($p), $posts));
    }
}
