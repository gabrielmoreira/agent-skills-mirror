/** Commands (SKILL.md §6): immutable classes for @nestjs/cqrs. */
export class CreatePostCommand {
  constructor(
    readonly title: string,
    readonly slug: string,
    readonly summary: string,
    readonly body: string,
  ) {}
}

export class PublishPostCommand {
  constructor(readonly id: string) {}
}
