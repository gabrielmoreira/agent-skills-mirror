/** Domain ports (SKILL.md §3): interfaces implemented by Persistence adapters. */
import type { Post } from "../aggregate/post.js";

/** Outbound port per aggregate root. */
export interface PostRepository {
  save(post: Post): Promise<Post>;
  get(id: string): Promise<Post | null>;
  listAll(): Promise<Post[]>;
  listByAuthor(authorId: string): Promise<Post[]>;
  listPublished(): Promise<Post[]>;
  delete(post: Post): Promise<void>;
}

/** Current-user port: user id + roles only (SKILL.md §9 leak note). */
export interface CurrentUserPort {
  userId(): string;
  hasRole(role: string): boolean;
}

/** Transaction boundary (SKILL.md §3): one per use case. */
export interface UnitOfWork {
  commit(): Promise<void>;
  rollback(): Promise<void>;
}
