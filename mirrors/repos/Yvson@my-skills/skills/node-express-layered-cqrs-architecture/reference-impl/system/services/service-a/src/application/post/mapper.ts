/** Aggregate→Response mapper (SKILL.md §6). Aggregates are built via factories, never mapped into existence. */
import type { Post } from "../../domain/index.js";
import type { PostResponse } from "./response.js";

export function toResponse(post: Post): PostResponse {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug.value,
    status: post.status,
  };
}
