/** Repository adapters implementing domain ports (SKILL.md §3 Persistence). */
import { PrismaClient } from "@prisma/client";
import type { PostRepository, UnitOfWork } from "../domain/index.js";
import type { Post } from "../domain/index.js";
import { fromDomain, toDomain } from "./models.js";

/** Prisma-backed Post repository. Writes run on the client; the UoW commits via $transaction in handlers that need atomicity (SKILL.md §3). */
export class PrismaPostRepository implements PostRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(post: Post): Promise<Post> {
    const row = fromDomain(post);
    await this.prisma.post.upsert({
      where: { id: row.id },
      create: row,
      update: {
        title: row.title,
        slug: row.slug,
        summary: row.summary,
        body: row.body,
        status: row.status,
        updatedAt: row.updatedAt,
      },
    });
    return post;
  }

  async get(id: string): Promise<Post | null> {
    const row = await this.prisma.post.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async listAll(): Promise<Post[]> {
    const rows = await this.prisma.post.findMany({ orderBy: { createdAt: "asc" } });
    return rows.map(toDomain);
  }

  async listByAuthor(authorId: string): Promise<Post[]> {
    const rows = await this.prisma.post.findMany({
      where: { authorId },
      orderBy: { createdAt: "asc" },
    });
    return rows.map(toDomain);
  }

  async listPublished(): Promise<Post[]> {
    const rows = await this.prisma.post.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "asc" },
    });
    return rows.map(toDomain);
  }

  async delete(post: Post): Promise<void> {
    await this.prisma.post.delete({ where: { id: post.id } });
  }
}

/** Prisma transaction as Unit of Work (SKILL.md §3). */
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  async commit(): Promise<void> {
    // Prisma commits per-operation outside an explicit $transaction block;
    // handlers that need multi-write atomicity wrap calls in prisma.$transaction.
    void this.prisma;
  }

  async rollback(): Promise<void> {
    void this.prisma;
  }
}
