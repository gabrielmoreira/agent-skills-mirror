/** Aggregate→Response mapper (SKILL.md §6). Aggregates are built via factories, never mapped into existence. */
import type { Post } from "../../domain/index";
import type { PostResponse } from "./response";

export function toResponse(post: Post): PostResponse {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug.value,
    status: post.status,
  };
}
