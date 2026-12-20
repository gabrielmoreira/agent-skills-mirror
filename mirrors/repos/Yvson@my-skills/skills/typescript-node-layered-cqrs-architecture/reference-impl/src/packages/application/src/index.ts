/** Application package barrel (SKILL.md §2): depends ONLY on domain. */
export { EntityNotFoundError, EntityAlreadyExistsError } from "./shared/errors.js";
export { EventBus, PostHandlers } from "./post/handler.js";
export { makePostHandlers } from "./config.js";
export { createPostSchema, validateCreate } from "./post/validator.js";
export { toResponse } from "./post/mapper.js";
export type { CreatePostCommand, PublishPostCommand } from "./post/command.js";
export type { GetAllPostsQuery, GetFeedQuery } from "./post/query.js";
export type { PostResponse, GetAllPostsResponse } from "./post/response.js";
