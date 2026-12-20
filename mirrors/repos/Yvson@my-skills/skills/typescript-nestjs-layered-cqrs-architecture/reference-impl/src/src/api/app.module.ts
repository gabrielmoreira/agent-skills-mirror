/** Root module (SKILL.md §4.2): imports ONLY. */
import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { ApiConfigModule } from "./config/config.module";
import { PostsModule } from "./posts/posts.module";
import { CurrentUserContext } from "./security";

@Module({
  imports: [ApiConfigModule, TerminusModule, PostsModule],
  providers: [CurrentUserContext],
  exports: [CurrentUserContext],
})
export class AppModule {}
