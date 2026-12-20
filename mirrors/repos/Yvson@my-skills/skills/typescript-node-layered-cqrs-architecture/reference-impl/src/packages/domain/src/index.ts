/** Domain package barrel (SKILL.md §2): ZERO Express/Prisma dependencies. */
export { DomainError } from "./errors.js";
export { PostStatus } from "./enums.js";
export { Slug } from "./value-object/slug.js";
export { PostCreated, PostPublished } from "./event/post-events.js";
export { AggregateRoot } from "./aggregate/base.js";
export { Post } from "./aggregate/post.js";
export type { PostRepository, CurrentUserPort, UnitOfWork } from "./port/ports.js";
