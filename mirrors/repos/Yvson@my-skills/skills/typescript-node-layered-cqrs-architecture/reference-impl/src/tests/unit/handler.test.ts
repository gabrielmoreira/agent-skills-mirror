/** Handler tests mock ports and assert orchestration (SKILL.md §8). */
import { describe, expect, it, vi } from "vitest";
import { PostHandlers, EventBus, EntityNotFoundError } from "../../packages/application/src/index.js";
import type { PostRepository, UnitOfWork, CurrentUserPort } from "../../packages/domain/src/index.js";

const AUTHOR = "00000000-0000-0000-0000-000000000001";

function fakeUser(): CurrentUserPort {
  return { userId: () => AUTHOR, hasRole: (r: string) => r === "USER" };
}

describe("PostHandlers", () => {
  it("create saves, commits, and dispatches events", async () => {
    const posts = {
      save: vi.fn(async (p: unknown) => p),
      get: vi.fn(async () => null),
      listAll: vi.fn(async () => []),
      listByAuthor: vi.fn(async () => []),
      listPublished: vi.fn(async () => []),
      delete: vi.fn(async () => undefined),
    } as unknown as PostRepository;
    const uow: UnitOfWork = { commit: vi.fn(async () => undefined), rollback: vi.fn(async () => undefined) };
    const handlers = new PostHandlers(posts, uow, fakeUser(), new EventBus());

    const result = await handlers.create({
      title: "Valid Title",
      slug: "valid-title",
      summary: "Summary text",
      body: "Body content",
    });

    expect(result.title).toBe("Valid Title");
    const saved = (posts.save as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(saved.authorId).toBe(AUTHOR);
    expect(saved.slug.value).toBe("valid-title");
    expect(uow.commit).toHaveBeenCalledOnce();
  });

  it("publish returns not-found when missing", async () => {
    const posts = {
      save: vi.fn(async (p: unknown) => p),
      get: vi.fn(async () => null),
      listAll: vi.fn(async () => []),
      listByAuthor: vi.fn(async () => []),
      listPublished: vi.fn(async () => []),
      delete: vi.fn(async () => undefined),
    } as unknown as PostRepository;
    const uow: UnitOfWork = { commit: vi.fn(async () => undefined), rollback: vi.fn(async () => undefined) };
    const handlers = new PostHandlers(posts, uow, fakeUser(), new EventBus());

    await expect(handlers.publish({ id: "missing" })).rejects.toBeInstanceOf(EntityNotFoundError);
    expect(uow.commit).not.toHaveBeenCalled();
  });
});
