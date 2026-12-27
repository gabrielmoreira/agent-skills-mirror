# Tactical building blocks

For code inside one full-depth bounded context. Use a pattern only when it holds a rule.

## Value objects

Defined only by their attributes: immutable, compared by value, validated at construction, carrying behavior. Make any primitive that has rules (an amount, an ID, a percentage, an email) a value object, and model whole values: a `FullName`, not two strings.

## Entities

An identity that persists while attributes change; equality by identity. Generate the ID before saving, since creation events need it. Push descriptive data into value objects.

## Aggregates

A cluster of entities and values changed as one unit to protect an invariant. Its **root** is the only entry point, the only thing outside code refers to, and the only thing a repository loads.

| # | Rule | Why |
| --- | --- | --- |
| 1 | Model true invariants in consistency boundaries | Only rules that must hold *immediately* justify clustering objects |
| 2 | Design small aggregates | Big clusters load slowly and collide under concurrency; default to a root plus a few value objects |
| 3 | Reference other aggregates by identity | Hold `productId`, not `product`; keeps boundaries honest and storage flexible |
| 4 | Use eventual consistency outside the boundary | Change one aggregate per transaction; update the others by reacting to its events |

When someone says "these must be consistent", ask the domain expert what happens if they are out of sync for a few seconds. When nothing bad, make them separate aggregates.

Break a rule only for a stated reason (the UI creates several aggregates in one gesture, no messaging yet, mandated global transactions, query performance), and record it in an ADR.

```ts
type CredentialStatus = "valid" | "suspended" | "revoked";

export class Credential {
  private pending: DomainEvent[] = [];

  private constructor(
    readonly id: CredentialId,
    readonly holderId: HolderId,        // another aggregate, by identity
    readonly docType: DocType,          // value object
    private status: CredentialStatus,
    private validity: ValidityPeriod,   // value object
  ) {}

  static issue(id: CredentialId, holder: HolderId, docType: DocType,
               validity: ValidityPeriod, at: Date): Credential {
    const c = new Credential(id, holder, docType, "valid", validity);
    c.record({ type: "CredentialIssued", credentialId: id, docType, occurredOn: at });
    return c;
  }

  revoke(reason: RevocationReason, at: Date): void {
    if (this.status === "revoked") return; // idempotent
    this.status = "revoked";
    this.record({ type: "CredentialRevoked", credentialId: this.id, reason, occurredOn: at });
  }

  isPresentable(now: Date): boolean {
    return this.status === "valid" && this.validity.contains(now);
  }

  pullEvents(): DomainEvent[] { const e = this.pending; this.pending = []; return e; }
  private record(e: DomainEvent) { this.pending.push(e); }
}
```

A `Wallet` holding every credential is a read model, not an aggregate: credentials share no invariant.

## Domain events

Something that happened that experts care about, in the past tense (`CredentialRevoked`). Immutable, with the aggregate's identity, a timestamp, and just enough data for subscribers.

The aggregate records events; the application service publishes them after saving. Store them in the same transaction as the aggregate and forward them afterwards (a *transactional outbox*) when none may be lost.

```ts
export class RevokeCredential {
  constructor(private repo: CredentialRepository,
              private events: EventPublisher,
              private clock: Clock) {}

  async execute(cmd: { credentialId: string; reason: RevocationReason }) {
    const credential = await this.repo.byId(CredentialId.from(cmd.credentialId));
    if (!credential) throw new NotFound("credential", cmd.credentialId);

    credential.revoke(cmd.reason, this.clock.now());    // the domain decides
    await this.repo.save(credential);                   // one aggregate per transaction
    await this.events.publish(credential.pullEvents()); // others react later
  }
}
```

**Receivers** are *idempotent*, *order-tolerant* (versions or timestamps when order matters), *translated at the border* (through the ACL), and *explicit about in-flight states* (requested, ready, failed).

**Long-running processes** across contexts hold their progress as a status, with failures and timeouts as visible states.

**Offline**: status carries *when it was last confirmed*, and a named policy decides what is acceptable ("confirmed within 24 hours").

## Domain services and application services

| | Domain service | Application service |
| --- | --- | --- |
| Lives in | Domain model | Application layer |
| Holds | A business operation spanning several objects, or an external policy | Coordination: load, call, save, publish |
| Example | `TransferPolicy.canTransfer(a, b, amount)` | `TransferFunds.execute(cmd)` |
| Knows | Domain types only | Repositories, transactions, security, events |

Both are stateless and named in the language. Logic that only touches one object's data belongs on that object.

## Repositories

One per aggregate type, never per table or child entity. The interface (a port) lives in the domain, the implementation (an adapter) outside.

| Flavor | Behaves like | Fits |
| --- | --- | --- |
| Collection-oriented | A set: add once, changes tracked automatically | ORMs with a unit of work |
| Persistence-oriented | Explicit `save()` after each change | Document and key-value stores, mobile storage, most TypeScript |

## Factories

Create a complex object so that it is born valid, often as a method on another root that enforces the rule: `forum.startDiscussion(id, author, subject)` throws when the forum is closed.

## Specifications

A business rule as a named predicate object (`CanAnswerRequest.isSatisfiedBy(credential)`), to validate, select, or describe what to build.

## Supple design

| Practice | In code |
| --- | --- |
| Intention-revealing interfaces | Names state effect and purpose, so callers never read the implementation |
| Side-effect-free functions | As much logic as possible in functions that return results, usually on value objects |
| Assertions | Pre- and post-conditions and invariants stated in code and tests |
| Conceptual contours | Code split along the domain's natural seams, so changes stay local |
| Standalone classes | Few dependencies; a class understandable alone |
| Closure of operations | Operations returning their inputs' type (value + value = value) compose cleanly |
| Declarative style | Specifications and values combined to describe rules, not step-by-step procedures |
