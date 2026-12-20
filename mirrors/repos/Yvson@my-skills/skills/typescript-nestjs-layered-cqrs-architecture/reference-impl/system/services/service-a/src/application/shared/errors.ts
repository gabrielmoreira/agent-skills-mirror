/** Typed application errors (SKILL.md §7): mapped once by error middleware. */
export class EntityNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EntityNotFoundError";
  }
}

export class EntityAlreadyExistsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EntityAlreadyExistsError";
  }
}
