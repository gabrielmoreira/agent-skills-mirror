# Type system discipline

Let the type checker reject impossible states, mixed-up primitives, and unhandled cases.

- **Invalid states can't be written.** Express the domain shape (see data-shape-first.md) as unions, enums, or sum types the checker enforces, and make a field required when it is always set.
- **Look-alike primitives get their own types.** When two values share a primitive type but mean different things (a user id and an order id, cents and dollars, milliseconds and seconds), give each its own type (a branded type, newtype, or value class) and validate once where it is created.
- **Outside data gets its type from one parse where it enters** (see boundary-discipline.md).
- **Types come from the schema that owns the shape.** When OpenAPI, protobuf, GraphQL, or a validation or database schema defines it, derive the type from that schema instead of writing a parallel one by hand.
- **Matches are exhaustive.** A switch over a union fails the type check when someone adds a variant: `never` in TypeScript, no wildcard arm in Rust, `assert_never` in typed Python.
- **A type claim is backed by a check.** A cast or a type guard tells the checker something it can't verify, so it comes only after a check that proves it, and a guard checks every part of what it claims. A guard that claims more than it checks is worse than a cast, because its name says the value is safe.
- **Keep the loosest type every operation is total on.** Tighten a type (non-empty, branded, narrowed) where the loose one forces a cast, a non-null assertion, or a "can't happen" throw, and not before.

In a dynamic language, the same ideas hold through the project's own tools: enums and dataclasses, type hints its checker enforces, a validation schema at the boundary.

**Test:** adding a variant breaks the type check at every place that must handle it, no function takes two same-typed parameters a caller could swap, and every cast or guard in the diff follows a check that proves its claim.
