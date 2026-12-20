/** Posts feature module (SKILL.md §4.2): imports ONLY — wiring lives here. */
import { Module } from "@nestjs/common";
import { CqrsModule } from "@nestjs/cqrs";
import { PrismaClient } from "@prisma/client";
import { EventBus, PostHandlers } from "../../application/post/handler";
import {
  CreatePostHandler,
  GetAllPostsHandler,
  GetFeedHandler,
  PublishPostHandler,
} from "../../application/post/post.handlers";
import { PrismaPostRepository, PrismaUnitOfWork } from "../../persistence";
import { PostsController } from "./posts.controller";
import { CurrentUserContext, JwtAuthGuard, OptionalAuthGuard, currentUserContext } from "../security";

export const PRISMA = "PRISMA_CLIENT";

@Module({
  imports: [CqrsModule],
  controllers: [PostsController],
  providers: [
    { provide: PRISMA, useFactory: () => new PrismaClient() },
    CurrentUserContext,
    JwtAuthGuard,
    OptionalAuthGuard,
    {
      provide: PostHandlers,
      inject: [PRISMA, CurrentUserContext],
      useFactory: (prisma: PrismaClient, userContext: CurrentUserContext) =>
        new PostHandlers(
          new PrismaPostRepository(prisma),
          new PrismaUnitOfWork(prisma),
          // Port adapter delegating to the per-request holder (SKILL.md §4.5).
          {
            userId: () => currentUserContext.current.userId(),
            hasRole: (role: string) => currentUserContext.current.hasRole(role),
          },
          new EventBus(),
        ),
    },
    CreatePostHandler,
    PublishPostHandler,
    GetAllPostsHandler,
    GetFeedHandler,
  ],
})
export class PostsModule {}
