/** Domain errors (SKILL.md §3.1/§7): mapped to 400 Problem JSON by middleware. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}
