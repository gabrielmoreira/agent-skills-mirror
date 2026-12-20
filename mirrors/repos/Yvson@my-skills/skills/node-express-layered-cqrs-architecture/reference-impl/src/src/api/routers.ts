/** Thin routers (SKILL.md §4.4): authorize → validate → delegate → respond. No logic. */
import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { makePostHandlers } from "../application/index.js";
import { PrismaPostRepository, PrismaUnitOfWork } from "../persistence/index.js";
import { createPostSchema } from "../application/index.js";
import { optionalAuth, requireAuth } from "./security.js";
import type { Config } from "./config.js";

export function postRoutes(prisma: PrismaClient, config: Config): Router {
  const router = Router();

  const handlersFor = (user: NonNullable<Express.Request["currentUser"]>) =>
    makePostHandlers(
      new PrismaPostRepository(prisma),
      new PrismaUnitOfWork(prisma),
      user,
    );

  router.get("/health/live", (_req, res) => res.json({ status: "ok" }));
  router.get("/health/ready", (_req, res) => res.json({ status: "ok" }));

  router.get("/api/v1/posts/feed", optionalAuth(config.jwtSecret), async (req, res, next) => {
    try {
      const result = await handlersFor(req.currentUser!).getFeed({});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/api/v1/posts", requireAuth(config.jwtSecret), async (req, res, next) => {
    try {
      const result = await handlersFor(req.currentUser!).getAll({});
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/api/v1/posts", requireAuth(config.jwtSecret), async (req, res, next) => {
    try {
      const payload = createPostSchema.parse(req.body);
      const result = await handlersFor(req.currentUser!).create(payload);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/api/v1/posts/:id/publish", requireAuth(config.jwtSecret), async (req, res, next) => {
    try {
      const result = await handlersFor(req.currentUser!).publish({ id: req.params.id });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
