# Architecture around the model

Domain logic never mixes with UI, persistence, or framework code.

## Hexagonal (ports and adapters)

Everything external connects through **ports**, interfaces the inside owns, implemented by **adapters** outside. Dependencies point inward.

| Ring | Holds | Never holds |
| --- | --- | --- |
| Domain model | Business rules, invariants, domain events, domain services | Framework imports, SQL, HTTP, UI state |
| Application services | One method per use case: load aggregates, call the domain, save, publish events; transactions and authorization | Business rules (an `if` that encodes policy belongs in the domain) |
| Adapters | Translation between technology and ports: controllers, repositories, message consumers, ACLs | Decisions the business cares about |

On a mobile app, native modules, storage, and backend clients are adapters.

## Light contexts

Handlers or components call a small module that owns the rules, and that module calls the database directly or through a thin repository.

## Modules

Group code by domain concept (`credentials/`), not by technical type (`models/`, `services/`). A bounded context is usually one top-level module:

```text
src/
  credentials/          ← bounded context
    domain/             ← aggregates, value objects, events, ports
    application/        ← use cases
    adapters/           ← repositories, controllers, ACLs
  presentation/
```

## Module or service

A bounded context is a module in a single deployable until one of these makes it a service:

- different teams need to release on their own schedule;
- it must scale, fail, or be secured separately;
- it runs somewhere else (a device, an edge worker, another vendor's platform).

Allow no imports across contexts except through their published API or events.

## CQRS and event sourcing

Each needs a stated reason and an ADR.

- **CQRS**, read models apart from the aggregates: when screens need data shaped very differently from the aggregates, or read and write loads diverge.
- **Event sourcing**, an aggregate stored as its events: when an audit trail or questions about past states justify versioning events forever and harder queries.
