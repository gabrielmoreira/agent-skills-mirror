/** Prisma row mapping (SKILL.md §3.1): Persistence-owned; domain stays annotation-free. */
import { Post, PostStatus, Slug } from "../domain/index.js";
import type { Post as PostRow } from "@prisma/client";

/** Maps a domain Post to a Prisma row shape. */
export function fromDomain(post: Post): Omit<PostRow, never> {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug.value,
    summary: post.summary,
    body: post.body,
    status: post.status,
    authorId: post.authorId,
    createdAt: post.createdAt ?? new Date(),
    updatedAt: post.updatedAt,
    deletedAt: post.deletedAt,
  };
}

/** Rehydrates a domain Post from a row (factory + behavior, SKILL.md §3.1). */
export function toDomain(row: PostRow): Post {
  const status = row.status === PostStatus.Published ? PostStatus.Published : PostStatus.Draft;
  const post = Post.rehydrate(
    row.id,
    row.title,
    Slug.fromExisting(row.slug),
    row.summary,
    row.body,
    row.authorId,
    status,
    row.createdAt,
  );
  return post;
}
