/** Domain package barrel (SKILL.md §2): ZERO Express/Prisma dependencies. */
export { DomainError } from "./errors";
export { PostStatus } from "./enums";
export { Slug } from "./value-object/slug";
export { PostCreated, PostPublished } from "./event/post-events";
export { AggregateRoot } from "./aggregate/base";
export { Post } from "./aggregate/post";
export type { PostRepository, CurrentUserPort, UnitOfWork } from "./port/ports";
