/** App factory (SKILL.md §4.2): middleware + routers — registration ONLY. */
import cors from "cors";
import express from "express";
import type { PrismaClient } from "@prisma/client";
import type { Config } from "./config.js";
import { errorMiddleware } from "./errors.js";
import { postRoutes } from "./routers.js";

export function createApp(prisma: PrismaClient, config: Config): express.Express {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(postRoutes(prisma, config));
  app.use(errorMiddleware);
  return app;
}
