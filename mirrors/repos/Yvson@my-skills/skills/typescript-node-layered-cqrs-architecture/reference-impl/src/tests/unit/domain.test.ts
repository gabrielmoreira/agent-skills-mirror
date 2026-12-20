/** Aggregate/value-object tests need no mocks (SKILL.md §3.1). */
import { describe, expect, it } from "vitest";
import { DomainError, Post, PostStatus, Slug } from "../../packages/domain/src/index.js";
import { PostCreated, PostPublished } from "../../packages/domain/src/index.js";

const AUTHOR = "00000000-0000-0000-0000-000000000001";

describe("Slug", () => {
  it("normalizes and validates", () => {
    expect(Slug.of("Hello World!").value).toBe("hello-world");
    expect(() => Slug.of("ab")).toThrow(DomainError);
  });
});

describe("Post", () => {
  it("create raises PostCreated and starts draft", () => {
    const post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR);
    expect(post.status).toBe(PostStatus.Draft);
    expect(post.domainEvents.some((e) => e instanceof PostCreated)).toBe(true);
  });

  it("publish enforces invariants and raises PostPublished", () => {
    const post = Post.create("Valid Title", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR);
    post.clearDomainEvents();
    post.publish(new Date());
    expect(post.status).toBe(PostStatus.Published);
    expect(post.domainEvents.some((e) => e instanceof PostPublished)).toBe(true);
    expect(() => post.publish(new Date())).toThrow(/already published/);
  });

  it("create rejects short title", () => {
    expect(() =>
      Post.create("ab", Slug.of("valid-title"), "Summary text", "Body content", AUTHOR),
    ).toThrow(DomainError);
  });
});
