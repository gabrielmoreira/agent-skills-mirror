/** Persistence package barrel (SKILL.md §2): Prisma adapter — depends ONLY on domain. */
export { PrismaPostRepository, PrismaUnitOfWork } from "./repositories";
export { databaseUrl, makePrismaClient } from "./config";
export { fromDomain, toDomain } from "./models";
