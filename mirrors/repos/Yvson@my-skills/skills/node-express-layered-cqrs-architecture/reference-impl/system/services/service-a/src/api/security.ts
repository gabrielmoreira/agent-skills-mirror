/** JWT bearer middleware + CurrentUserPort adapter (SKILL.md §4.4/§7).
 * Prefer user id + roles only — exposing claims is a known leak (SKILL.md §9). */
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { CurrentUserPort } from "../domain/index.js";
import { problem } from "./errors.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      currentUser?: CurrentUserPort;
    }
  }
}

interface Claims {
  sub: string;
  groups?: string[];
  roles?: string[];
}

/** CurrentUserPort adapter over JWT claims. */
export class CurrentUser implements CurrentUserPort {
  constructor(
    private readonly user: string,
    private readonly roles: string[],
  ) {}

  userId(): string {
    return this.user;
  }
  hasRole(role: string): boolean {
    return this.roles.includes(role);
  }
}

function decodeBearer(req: Request, secret: string): CurrentUser | null {
  const header = req.header("Authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  try {
    const claims = jwt.verify(header.slice(7), secret) as Claims;
    return new CurrentUser(claims.sub, claims.groups ?? claims.roles ?? []);
  } catch {
    return null;
  }
}

/** Rejects requests without a valid bearer token (SKILL.md §7). */
export function requireAuth(secret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = decodeBearer(req, secret);
    if (!user) {
      res.status(401).json(problem(401, "Unauthorized", "missing or invalid bearer token"));
      return;
    }
    req.currentUser = user;
    next();
  };
}

/** Attaches a user when a valid token is present (feed endpoint). */
export function optionalAuth(secret: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    req.currentUser = decodeBearer(req, secret) ?? new CurrentUser("00000000-0000-0000-0000-000000000000", []);
    next();
  };
}
