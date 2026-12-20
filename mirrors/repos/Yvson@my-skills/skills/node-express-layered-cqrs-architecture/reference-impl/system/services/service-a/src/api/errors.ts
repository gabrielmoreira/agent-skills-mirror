/** Problem JSON error middleware (SKILL.md §7): translate once, RFC 7807. */
import type { NextFunction, Request, Response } from "express";
import { DomainError } from "../domain/index.js";
import { EntityNotFoundError } from "../application/index.js";
import { ZodError } from "zod";

export function problem(status: number, title: string, detail = ""): Record<string, unknown> {
  const body: Record<string, unknown> = { title, status };
  if (detail) body.detail = detail;
  return body;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorMiddleware(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof EntityNotFoundError) {
    res.status(404).json(problem(404, "Not Found", err.message));
    return;
  }
  if (err instanceof DomainError) {
    res.status(400).json(problem(400, "Bad Request", err.message));
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json(problem(400, "Bad Request", (err as ZodError).issues.map((i) => i.message).join("; ")));
    return;
  }
  res.status(500).json(problem(500, "Internal Server Error", err instanceof Error ? err.message : String(err)));
}
