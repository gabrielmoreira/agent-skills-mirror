/** Application package barrel (SKILL.md §2): depends ONLY on domain. */
export { EntityNotFoundError, EntityAlreadyExistsError } from "./shared/errors";
export { EventBus, PostHandlers } from "./post/handler";
export { makePostHandlers } from "./config";
export { createPostSchema, validateCreate } from "./post/validator";
export { toResponse } from "./post/mapper";
export type { CreatePostCommand, PublishPostCommand } from "./post/command";
export type { GetAllPostsQuery, GetFeedQuery } from "./post/query";
export type { PostResponse, GetAllPostsResponse } from "./post/response";
