/** Application services (SKILL.md §3/§6): orchestration only.
 * Load-or-create aggregate → invoke behavior → save → commit → publish events. */
import { Post, Slug } from "../../domain/index.js";
import type { CurrentUserPort, PostRepository, UnitOfWork } from "../../domain/index.js";
import { EntityNotFoundError } from "../shared/errors.js";
import type { CreatePostCommand, PublishPostCommand } from "./command.js";
import { toResponse } from "./mapper.js";
import type { GetAllPostsQuery, GetFeedQuery } from "./query.js";
import type { GetAllPostsResponse, PostResponse } from "./response.js";
import { validateCreate } from "./validator.js";

/** Minimal in-process event bus (SKILL.md §10.1). */
export class EventBus {
  readonly #handlers = new Map<string, Array<(e: unknown) => void>>();

  subscribe(eventType: string, handler: (e: unknown) => void): void {
    const list = this.#handlers.get(eventType) ?? [];
    list.push(handler);
    this.#handlers.set(eventType, list);
  }

  publish(event: unknown): void {
    const name = (event as { constructor: { name: string } }).constructor.name;
    for (const h of this.#handlers.get(name) ?? []) h(event);
  }
}

export class PostHandlers {
  constructor(
    private readonly posts: PostRepository,
    private readonly uow: UnitOfWork,
    private readonly currentUser: CurrentUserPort,
    private readonly bus: EventBus,
  ) {}

  async create(cmd: CreatePostCommand): Promise<PostResponse> {
    validateCreate(cmd);
    const post = Post.create(
      cmd.title,
      Slug.of(cmd.slug),
      cmd.summary,
      cmd.body,
      this.currentUser.userId(),
    );
    await this.posts.save(post);
    await this.uow.commit();
    for (const e of post.domainEvents) this.bus.publish(e);
    post.clearDomainEvents();
    return toResponse(post);
  }

  async publish(cmd: PublishPostCommand): Promise<PostResponse> {
    const post = await this.posts.get(cmd.id);
    if (!post) throw new EntityNotFoundError(`Post ${cmd.id} was not found.`);
    post.publish(new Date());
    await this.posts.save(post);
    await this.uow.commit();
    for (const e of post.domainEvents) this.bus.publish(e);
    post.clearDomainEvents();
    return toResponse(post);
  }

  async getAll(_query: GetAllPostsQuery): Promise<GetAllPostsResponse> {
    // Visibility rules (SKILL.md §3): Admin=all, authenticated=own.
    const posts = this.currentUser.hasRole("ADMIN")
      ? await this.posts.listAll()
      : await this.posts.listByAuthor(this.currentUser.userId());
    return { posts: posts.map(toResponse) };
  }

  async getFeed(_query: GetFeedQuery): Promise<GetAllPostsResponse> {
    const posts = await this.posts.listPublished();
    return { posts: posts.map(toResponse) };
  }
}
