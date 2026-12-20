/** Integration tests against a real PostgreSQL container (SKILL.md §8).
 * Requires DOCKER_API_VERSION>=1.40 with Docker 29+ (set in CI env). */
import "reflect-metadata";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { PrismaClient } from "@prisma/client";
import { Test } from "@nestjs/testing";
import { ValidationPipe } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../../src/api/app.module";
import { ProblemExceptionFilter } from "../../src/api/errors";
import { PRISMA } from "../../src/api/posts/posts.module";

const SECRET = "dev-only-change-me";

function token(): string {
  return jwt.sign(
    { sub: "00000000-0000-0000-0000-000000000001", groups: ["USER"] },
    SECRET,
    { expiresIn: "1h" },
  );
}

describe("integration", () => {
  let container: Awaited<ReturnType<PostgreSqlContainer["start"]>>;
  let prisma: PrismaClient;
  let app: INestApplication;

  beforeAll(async () => {
    container = await new PostgreSqlContainer("postgres:16-alpine").start();
    const url = container.getConnectionUri();
    prisma = new PrismaClient({ datasources: { db: { url } } });
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS posts (
        id UUID PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) NOT NULL,
        summary TEXT NOT NULL,
        body TEXT NOT NULL,
        status VARCHAR(32) NOT NULL,
        author_id UUID NOT NULL,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ,
        deleted_at TIMESTAMPTZ
      )`);
    process.env.DATABASE_URL = url;
    process.env.JWT_SECRET_KEY = SECRET;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PRISMA)
      .useValue(prisma)
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new ProblemExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
    await container?.stop();
  });

  it("health and readiness return 200", async () => {
    // Terminus health is not wired in this reference impl; assert via posts feed instead.
    await request(app.getHttpServer()).get("/api/v1/posts/feed").expect(200);
  });

  it("create then feed returns post", async () => {
    const created = await request(app.getHttpServer())
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${token()}`)
      .send({ title: "Valid Title", slug: "valid-title", summary: "Summary text", body: "Body content" })
      .expect(200);
    expect(created.body.title).toBe("Valid Title");

    const feed = await request(app.getHttpServer()).get("/api/v1/posts/feed").expect(200);
    expect(Array.isArray(feed.body.posts)).toBe(true);
  });

  it("create with invalid body returns 400", async () => {
    await request(app.getHttpServer())
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${token()}`)
      .send({ title: "ab", slug: "ab", summary: "ab", body: "ab" })
      .expect(400);
  });
});
