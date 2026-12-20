/** Persistence package barrel (SKILL.md §2): Prisma adapter — depends ONLY on domain. */
export { PrismaPostRepository, PrismaUnitOfWork } from "./repositories.js";
export { databaseUrl, makePrismaClient } from "./config.js";
export { fromDomain, toDomain } from "./models.js";
