# Strategic design

## Subdomains

| Kind | What it is | Investment |
| --- | --- | --- |
| Core | What makes the business distinct | Deepest modeling, full DDD |
| Supporting | Specific to the business, no differentiator | Build simply; a good-enough model |
| Generic | A solved problem every business has (identity, billing, email, notifications) | Buy, use open source, or keep it minimal |

## Bounded contexts

A boundary, usually a module, package, or service owned by one team, inside which one model and one language hold. Aim for one per subdomain. The same word may mean different things in different contexts. Put a boundary around a legacy sprawl rather than rewriting it.

Signals that a boundary is needed:

- The same entity has optional fields only some features use.
- Two teams keep breaking each other's assumptions about a shared model.
- Experts from different departments disagree about what a term means, and both are right.

## Context map

Every bounded context, and the relationship between each pair that talks. *Upstream* is the side whose changes flow to the other; *downstream* depends on it.

| Pattern | Use when | Watch for |
| --- | --- | --- |
| Partnership | Two teams succeed or fail together and coordinate releases | Becoming permanently coupled |
| Shared kernel | A small, stable model genuinely belongs to both | The kernel growing; every change needs both teams |
| Customer / supplier | Downstream's needs can shape upstream's plans | Upstream's priorities silently winning |
| Conformist | Upstream won't change and its model is acceptable | Importing a poor model into your core |
| Anticorruption layer (ACL) | You must integrate with a model you don't want: legacy, vendor, a standard's library | Translation is real work; test it well |
| Open host service | Many consumers need the same capabilities | Designing the protocol for one consumer |
| Published language | A documented exchange format, often paired with an open host service | Leaking internal model details into it |
| Separate ways | Integration costs more than it gives | Duplicated effort later |

An ACL is one adapter that knows the foreign shapes and returns domain types: Collaboration never imports Identity's `User` or `Role`; its ACL returns its own `Author`, `Moderator`, and `Participant`.

## Integration styles

| Style | Strengths | Costs |
| --- | --- | --- |
| Synchronous API (REST, RPC, in-process call) | Simple to reason about; immediate answer | Temporal coupling: when upstream is down, so are you |
| Messaging with domain events | Autonomy, resilience, a natural audit trail | Eventual consistency; idempotency and ordering to handle |
| Shared database | Fast to start | Hidden coupling; avoid it between contexts |

Default: query synchronously when you need an answer now; publish an event when announcing that something happened. Inside one process, an in-memory event bus is enough.
