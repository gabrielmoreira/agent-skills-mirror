/** Exception filter → Problem JSON (SKILL.md §7): translate once, RFC 7807. */
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { DomainError } from "../domain";
import { EntityNotFoundError } from "../application";
import { ZodError } from "zod";

export function problem(status: number, title: string, detail = ""): Record<string, unknown> {
  const body: Record<string, unknown> = { title, status };
  if (detail) body.detail = detail;
  return body;
}

@Catch()
export class ProblemExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();

    if (exception instanceof EntityNotFoundError) {
      res.status(HttpStatus.NOT_FOUND).json(problem(404, "Not Found", exception.message));
      return;
    }
    if (exception instanceof DomainError) {
      res.status(HttpStatus.BAD_REQUEST).json(problem(400, "Bad Request", exception.message));
      return;
    }
    if (exception instanceof ZodError) {
      res
        .status(HttpStatus.BAD_REQUEST)
        .json(problem(400, "Bad Request", exception.issues.map((i) => i.message).join("; ")));
      return;
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const detail = typeof body === "string" ? body : JSON.stringify(body);
      res.status(status).json(problem(status, exception.message, detail));
      return;
    }
    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(problem(500, "Internal Server Error", exception instanceof Error ? exception.message : String(exception)));
  }
}
