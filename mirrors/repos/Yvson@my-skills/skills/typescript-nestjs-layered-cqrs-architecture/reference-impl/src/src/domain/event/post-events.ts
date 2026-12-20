/** Domain events (SKILL.md §10.1): past-tense facts raised by aggregates. */

export class PostCreated {
  readonly eventId = crypto.randomUUID();
  readonly occurredAt = new Date();
  readonly correlationId = crypto.randomUUID();
  constructor(
    readonly postId: string,
    readonly authorId: string,
  ) {}
}

export class PostPublished {
  readonly eventId = crypto.randomUUID();
  readonly occurredAt = new Date();
  readonly correlationId = crypto.randomUUID();
  constructor(
    readonly postId: string,
    readonly authorId: string,
    readonly datePublish: Date,
  ) {}
}
