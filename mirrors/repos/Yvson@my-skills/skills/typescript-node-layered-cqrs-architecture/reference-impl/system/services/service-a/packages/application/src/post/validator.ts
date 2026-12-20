/** Zod validation (SKILL.md §6): mirrors aggregate invariants for early errors. */
import { z } from "zod";
import type { CreatePostCommand } from "./command.js";

export const createPostSchema = z.object({
  title: z.string().min(3).max(255),
  slug: z.string().min(3).max(255),
  summary: z.string().min(3),
  body: z.string().min(3),
});

/** Validates a create command; throws ZodError on invalid input. */
export function validateCreate(cmd: CreatePostCommand): void {
  createPostSchema.parse(cmd);
}
