/** Application wiring helpers (SKILL.md §4.5): event bus + handler factory. */
import type { CurrentUserPort, PostRepository, UnitOfWork } from "../domain/index";
import { EventBus, PostHandlers } from "./post/handler";

export function makePostHandlers(
  posts: PostRepository,
  uow: UnitOfWork,
  currentUser: CurrentUserPort,
): PostHandlers {
  return new PostHandlers(posts, uow, currentUser, new EventBus());
}
