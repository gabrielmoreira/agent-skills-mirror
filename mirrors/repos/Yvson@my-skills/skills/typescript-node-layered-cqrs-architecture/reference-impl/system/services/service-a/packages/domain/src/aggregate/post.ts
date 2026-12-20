// domain/aggregate/post.ts (SKILL.md §3.1 sketch)
import { DomainError } from "../errors.js";
import { PostStatus } from "../enums.js";
import { PostCreated, PostPublished } from "../event/post-events.js";
import { Slug } from "../value-object/slug.js";
import { AggregateRoot } from "./base.js";

/** Rich Post aggregate: factory, guarded behavior, events. */
export class Post extends AggregateRoot {
  #title = "";
  #slug: Slug | null = null;
  #summary = "";
  #body = "";
  #status: PostStatus = PostStatus.Draft;
  #authorId: string | null = null;

  private constructor() {
    super();
  }

  static create(
    title: string,
    slug: Slug,
    summary: string,
    body: string,
    authorId: string,
  ): Post {
    Post.guardTitle(title);
    if (!summary.trim()) throw new DomainError("Summary is required.");
    if (!body.trim()) throw new DomainError("Body is required.");
    if (!authorId || authorId === "00000000-0000-0000-0000-000000000000") {
      throw new DomainError("AuthorId is required.");
    }
    const post = new Post();
    post.setId(crypto.randomUUID());
    post.#title = title;
    post.#slug = slug;
    post.#summary = summary;
    post.#body = body;
    post.#authorId = authorId;
    post.#status = PostStatus.Draft;
    post.stampCreated();
    post.registerEvent(new PostCreated(post.id, post.authorId));
    return post;
  }

  publish(when: Date): void {
    if (this.#status === PostStatus.Published) {
      throw new DomainError("Post is already published.");
    }
    if (!this.#body.trim()) {
      throw new DomainError("Cannot publish a post without a body.");
    }
    this.#status = PostStatus.Published;
    this.stampUpdated();
    this.registerEvent(new PostPublished(this.id, this.authorId, when));
  }

  rename(title: string): void {
    Post.guardTitle(title);
    this.#title = title;
    this.stampUpdated();
  }

  private static guardTitle(title: string): void {
    if (!title.trim() || title.length < 3 || title.length > 255) {
      throw new DomainError("Title must be 3-255 characters.");
    }
  }

  get title(): string {
    return this.#title;
  }
  get slug(): Slug {
    if (!this.#slug) throw new DomainError("Slug is required.");
    return this.#slug;
  }
  get summary(): string {
    return this.#summary;
  }
  get body(): string {
    return this.#body;
  }
  get status(): PostStatus {
    return this.#status;
  }
  get authorId(): string {
    return this.#authorId ?? "";
  }

  /** For Persistence rehydration only (SKILL.md §3.1). */
  static rehydrate(
    id: string,
    title: string,
    slug: Slug,
    summary: string,
    body: string,
    authorId: string,
    status: PostStatus,
    createdAt: Date,
  ): Post {
    const post = Post.create(title, slug, summary, body, authorId);
    post.setId(id);
    post.#status = status;
    post.clearDomainEvents();
    void createdAt;
    return post;
  }
}
