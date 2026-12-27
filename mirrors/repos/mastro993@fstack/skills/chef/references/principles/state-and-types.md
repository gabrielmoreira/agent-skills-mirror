# State and types

- Settle the types and the stored shape before the logic. One status field (a union, enum, or state machine) over booleans that must agree, changed in one function.
- Let the types rule out a state that can't happen when that deletes checks. When it only adds types, keep the plain shape.
- Keep one record and derive the rest instead of syncing copies. Prefer a return value to a mutation, and a local to a field or a global.
- Derive a type from the schema that owns the shape (OpenAPI, protobuf, GraphQL, a validation or database schema) instead of writing it again by hand.
- A cast or a type guard comes only after a check that proves everything it claims.
- Search for every place that reads the type. Where each value has its own answer, use one table keyed by the type, or an exhaustive switch, so the next value can't be missed. A plain comparison stays when one value is special.
- Give values a caller could swap, such as two ids or cents and euros, their own types where the language makes it cheap.
- Records stored in the old shape still work: carry them over, or say what fails.
