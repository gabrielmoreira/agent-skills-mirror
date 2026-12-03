export class NotFound extends Error {}
export class BadRequest extends Error {}

export const log = { lines: [], error(...args) { this.lines.push(args.join(" ")); } };

export function errorResponse(err) {
  if (err instanceof NotFound) return { status: 404, body: err.message };
  if (err instanceof BadRequest) return { status: 400, body: err.message };
  log.error("unhandled", err.message);
  return { status: 500, body: "internal error" };
}
