/** Commands (SKILL.md §6): immutable types. */
export interface CreatePostCommand {
  readonly title: string;
  readonly slug: string;
  readonly summary: string;
  readonly body: string;
}

export interface PublishPostCommand {
  readonly id: string;
}
