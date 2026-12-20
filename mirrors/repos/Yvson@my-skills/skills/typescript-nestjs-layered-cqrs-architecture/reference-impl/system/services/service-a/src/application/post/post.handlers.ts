/** @nestjs/cqrs handlers (SKILL.md §3 Application): delegate to PostHandlers. */
import { CommandHandler, ICommandHandler, IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { PostHandlers } from "./handler";
import { CreatePostCommand, PublishPostCommand } from "./command";
import { GetAllPostsQuery, GetFeedQuery } from "./query";
import type { GetAllPostsResponse, PostResponse } from "./response";

@CommandHandler(CreatePostCommand)
export class CreatePostHandler implements ICommandHandler<CreatePostCommand> {
  constructor(private readonly handlers: PostHandlers) {}

  async execute(command: CreatePostCommand): Promise<PostResponse> {
    return this.handlers.create(command);
  }
}

@CommandHandler(PublishPostCommand)
export class PublishPostHandler implements ICommandHandler<PublishPostCommand> {
  constructor(private readonly handlers: PostHandlers) {}

  async execute(command: PublishPostCommand): Promise<PostResponse> {
    return this.handlers.publish(command);
  }
}

@QueryHandler(GetAllPostsQuery)
export class GetAllPostsHandler implements IQueryHandler<GetAllPostsQuery> {
  constructor(private readonly handlers: PostHandlers) {}

  async execute(query: GetAllPostsQuery): Promise<GetAllPostsResponse> {
    return this.handlers.getAll(query);
  }
}

@QueryHandler(GetFeedQuery)
export class GetFeedHandler implements IQueryHandler<GetFeedQuery> {
  constructor(private readonly handlers: PostHandlers) {}

  async execute(query: GetFeedQuery): Promise<GetAllPostsResponse> {
    return this.handlers.getFeed(query);
  }
}
