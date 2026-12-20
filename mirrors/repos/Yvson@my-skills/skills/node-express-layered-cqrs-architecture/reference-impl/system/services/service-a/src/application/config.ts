/** Application wiring helpers (SKILL.md §4.5): event bus + handler factory. */
import type { CurrentUserPort, PostRepository, UnitOfWork } from "../domain/index.js";
import { EventBus, PostHandlers } from "./post/handler.js";

export function makePostHandlers(
  posts: PostRepository,
  uow: UnitOfWork,
  currentUser: CurrentUserPort,
): PostHandlers {
  return new PostHandlers(posts, uow, currentUser, new EventBus());
}
