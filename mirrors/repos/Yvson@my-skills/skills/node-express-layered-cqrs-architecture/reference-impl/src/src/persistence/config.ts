/** Persistence wiring (SKILL.md §4.5): Prisma client factory from env. */
import { PrismaClient } from "@prisma/client";

/** Builds the database URL from env (SKILL.md §4.3): DATABASE_URL wins. */
export function databaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const host = process.env.PGHOST ?? "localhost";
  const port = process.env.PGPORT ?? "5432";
  const db = process.env.PGDATABASE ?? "refdb";
  const user = process.env.PGUSER ?? "ref";
  const pass = process.env.PGPASSWORD ?? "ref";
  return `postgresql://${user}:${pass}@${host}:${port}/${db}?schema=public`;
}

/** Creates a Prisma client (SKILL.md §4.5). */
export function makePrismaClient(url?: string): PrismaClient {
  return new PrismaClient({ datasources: { db: { url: url ?? databaseUrl() } } });
}
