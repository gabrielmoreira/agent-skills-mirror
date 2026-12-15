---
name: api-reference-authoring
description: Create or revise an API reference that tells developers and integrators exactly what an interface accepts and returns, including authentication, parameters, request and response schemas, errors, limits, pagination and idempotency, derived from the specification or code. Use for REST, GraphQL, RPC, webhook and library API references, and for substantive rewrites or focused revisions of existing ones. Not for a guided walkthrough that teaches the API through a task; use `tutorial-authoring`. Not for configuration keys or command-line flags; use `configuration-reference-authoring`.
---

# API reference authoring

Write for two readers: the developer writing a call who needs the exact contract of one operation, and the integrator building something durable who must handle errors, limits, retries and version changes correctly. The first should be able to construct a valid request from the entry alone; the second should know every way the call can fail and what to do about it.

## Establish the brief

Read the request and supplied material before outlining. Identify the API, its style (REST, GraphQL, RPC, webhooks, library), the version documented, the authoritative sources (OpenAPI or other schema, protobuf or GraphQL definitions, source code, recorded responses), the operations in scope and the authentication methods. For a revision, identify which API version the existing reference describes and which it must now describe; do not silently mix versions. If the schema or code is inaccessible, request it or an accessible copy. Otherwise ask only questions whose answers would materially change the reference.

The user can supply as little as an API and a schema. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new reference, substantive rewrite, or focused revision]
API and style: [REST, GraphQL, RPC, webhooks, library]
Version documented:
Authoritative sources: [schema, definitions, code, recorded responses]
Operations in scope:
For a revision: [what to change and what to preserve]
```

## Document the contract

1. **Follow the API's structure and derive it from the source.** Organize by resource, service or module, and within each by operation, exactly as the API defines them; do not reorganize around a task. Take every path, method, field name, type and status code from the schema or code, never from memory or from a similar API. Where the schema and observed behavior differ, document the shipped behavior for the documented version and note the discrepancy. Mark unconfirmed facts visibly, such as `[BEHAVIOR NOT CONFIRMED]`.
2. **Specify every input completely.** For each operation, state the authentication method and the scopes or permissions required. For every parameter (path, query, header, body), give its name, location, type and format, whether it is required, its default, constraints (length, range, pattern, enumeration) and what it means. State how absent, null and empty values differ where the API distinguishes them. Give the request and response schemas field by field, including nested objects, nullable fields and read-only fields.
3. **Document failure and limits as part of the contract.** List each error status or code the operation can return, what condition causes it, and whether a retry can succeed. Give the error body schema once and refer to it. State rate limits and how they are signaled, pagination method and parameters, ordering guarantees, idempotency (which operations are safe to retry, and how idempotency keys work), timeouts and size limits. If a limit is not published, say so rather than estimating it.
4. **Make examples valid and labeled.** Every request and response example must validate against the schema for the documented version and be consistent with each other: the response should be what that request would return. Label each example with the operation and scenario it shows, use obviously fictitious identifiers and placeholder credentials, and never present an example value as a default or guarantee.
5. **Record versioning and lifecycle.** State the version documented, how clients select a version, and for each operation or field the version that introduced it and any deprecation with its replacement and announced removal date. Separate what the API *can* return from what a particular account, plan or configuration enables.

## Write and revise

- Write in plain, declarative sentences in the present tense. Lead each operation with one line on what it does, then the method and path or signature. Use tables for parameters and fields, code blocks for requests and responses, and consistent headings so every operation reads the same way. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check descriptions and examples for ambiguity about the **object, action and consequence**: “deletes the item” leaves open whether child records, attachments or audit history go with it; “deletes the item and its attachments; comments are retained and become unlinked” does not.
- In a substantive rewrite, preserve verified entries while correcting inaccuracies and restoring the API's structure. In a focused revision, change the requested operations and any shared schemas, errors or limits they affect; leave the rest intact. When documenting a new version, update lifecycle fields rather than appending notes.

## Review and deliver

Read the draft once as the developer: *Can I build a valid request from this entry alone, and do I know what a successful response looks like?* Then read it as the integrator: *What can fail, which failures should I retry, what limits will I hit, and what is changing?* Resolve gaps in the text. Validate every example against the schema, check that every parameter and error is accounted for, and remove any task walkthrough that belongs in a tutorial or how-to guide.

Unless the user specifies another format, return only the complete API reference as Markdown source in one fenced `markdown` block. If the reference contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
