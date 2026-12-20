/** JWT guard + CurrentUserPort adapter (SKILL.md §4.4/§7).
 * Prefer user id + roles only — exposing claims is a known leak (SKILL.md §9). */
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
} from "@nestjs/common";
import jwt from "jsonwebtoken";
import type { CurrentUserPort } from "../domain";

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

/**
 * Holder for the current user (SKILL.md §4.5).
 * Guards set it per request; PostHandlers read it via this port adapter.
 * Reference impl: module singleton (tests run sequentially). Production
 * upgrade: AsyncLocalStorage or request-scoped providers.
 */
export const currentUserContext: { current: CurrentUserPort } = {
  current: new CurrentUser("00000000-0000-0000-0000-000000000000", []),
};

/** Provider token kept for module wiring compatibility. */
@Injectable()
export class CurrentUserContext {
  set(user: CurrentUserPort): void {
    currentUserContext.current = user;
  }
  get(): CurrentUserPort {
    return currentUserContext.current;
  }
}

function decodeBearer(header: string | undefined, secret: string): CurrentUser | null {
  if (!header?.startsWith("Bearer ")) return null;
  try {
    const claims = jwt.verify(header.slice(7), secret) as Claims;
    return new CurrentUser(claims.sub, claims.groups ?? claims.roles ?? []);
  } catch {
    return null;
  }
}

/** Rejects requests without a valid bearer token (SKILL.md §7). */
@Injectable()
export class JwtAuthGuard implements CanActivate {

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const secret = process.env.JWT_SECRET_KEY ?? process.env.ISSUER_SIGNING_KEY ?? "dev-only-change-me";
    const user = decodeBearer(req.headers.authorization, secret);
    if (!user) throw new UnauthorizedException("missing or invalid bearer token");
    req.currentUser = user;
    currentUserContext.current = user;
    return true;
  }
}

/** Attaches a user when a valid token is present (feed endpoint). */
@Injectable()
export class OptionalAuthGuard implements CanActivate {

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const secret = process.env.JWT_SECRET_KEY ?? process.env.ISSUER_SIGNING_KEY ?? "dev-only-change-me";
    const user =
      decodeBearer(req.headers.authorization, secret) ??
      new CurrentUser("00000000-0000-0000-0000-000000000000", []);
    req.currentUser = user;
    currentUserContext.current = user;
    return true;
  }
}

/** Injects the CurrentUserPort adapter into handlers. */
export const CurrentUserParam = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentUserPort => {
    const req = ctx.switchToHttp().getRequest();
    return req.currentUser as CurrentUserPort;
  },
);
