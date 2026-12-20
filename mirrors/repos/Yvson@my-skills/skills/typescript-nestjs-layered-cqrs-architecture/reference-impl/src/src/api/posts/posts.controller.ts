/** Thin controller (SKILL.md §4.4): authorize → validate → delegate → respond. No logic. */
import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IsString, Length } from "class-validator";
import { CurrentUserParam, JwtAuthGuard, OptionalAuthGuard } from "../security";
import type { CurrentUserPort } from "../../domain";
import { PostHandlers } from "../../application/post/handler";
import { GetAllPostsQuery, GetFeedQuery } from "../../application/post/query";
import { createPostSchema } from "../../application/post/validator";

export class CreatePostDto {
  @IsString()
  @Length(3, 255)
  title!: string;

  @IsString()
  @Length(3, 255)
  slug!: string;

  @IsString()
  @Length(3)
  summary!: string;

  @IsString()
  @Length(3)
  body!: string;
}

@ApiTags("posts")
@ApiBearerAuth()
@Controller("api/v1/posts")
export class PostsController {
  constructor(@Inject(PostHandlers) private readonly handlers: PostHandlers) {}

  @Get("feed")
  @UseGuards(OptionalAuthGuard)
  async feed(@CurrentUserParam() _user: CurrentUserPort) {
    return this.handlers.getFeed(new GetFeedQuery());
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async getAll(@CurrentUserParam() _user: CurrentUserPort) {
    return this.handlers.getAll(new GetAllPostsQuery());
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async create(@Body() dto: CreatePostDto, @CurrentUserParam() _user: CurrentUserPort) {
    const payload = createPostSchema.parse(dto);
    return this.handlers.create({
      title: payload.title,
      slug: payload.slug,
      summary: payload.summary,
      body: payload.body,
    });
  }

  @Post(":id/publish")
  @UseGuards(JwtAuthGuard)
  async publish(@Param("id") id: string, @CurrentUserParam() _user: CurrentUserPort) {
    return this.handlers.publish({ id });
  }
}
