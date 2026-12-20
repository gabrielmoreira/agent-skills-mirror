/** AggregateRoot (SKILL.md §3.1/§10.1): identity, audit stamps, collected events. */
export abstract class AggregateRoot {
  #id = "";
  #createdAt: Date | null = null;
  #updatedAt: Date | null = null;
  #deletedAt: Date | null = null;
  #domainEvents: unknown[] = [];

  get id(): string {
    return this.#id;
  }
  get createdAt(): Date | null {
    return this.#createdAt;
  }
  get updatedAt(): Date | null {
    return this.#updatedAt;
  }
  get deletedAt(): Date | null {
    return this.#deletedAt;
  }
  get domainEvents(): readonly unknown[] {
    return [...this.#domainEvents];
  }

  protected setId(id: string): void {
    this.#id = id;
  }
  protected registerEvent(event: unknown): void {
    this.#domainEvents.push(event);
  }
  clearDomainEvents(): void {
    this.#domainEvents = [];
  }
  protected stampCreated(): void {
    this.#createdAt = new Date();
  }
  protected stampUpdated(): void {
    this.#updatedAt = new Date();
  }
}
