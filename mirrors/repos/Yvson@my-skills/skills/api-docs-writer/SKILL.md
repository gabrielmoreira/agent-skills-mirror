---
name: api-docs-writer
description: Write API endpoint documentation (method/path, auth, parameters, request/response examples, errors) from code or an OpenAPI spec. Use when the user asks to "document this endpoint/API", "write API docs", or needs reference docs for consumers.
metadata:
  namespace: docs
  topic: api-docs-writer
---

# API Docs Writer

Document endpoints from the actual code/spec — routes, validators, and error shapes as implemented, never as intended. Output **only** the Markdown docs.

## Per-endpoint format

```markdown
### `<METHOD> /path/{param}`

<One sentence: what it does and who may call it.>

- **Auth:** <required role/scope, or "public">
- **Path params:** `<name>` (<type>) — <meaning>
- **Query params:** `<name>` (<type>, default `<value>`) — <meaning>
- **Body:** <content type; fields table or schema link>

**Request**
```http
<METHOD> /path?query HTTP/1.1
Authorization: Bearer <token>

{ "field": "value" }
```

**Response `<status>`**
```json
{ "example": "shape" }
```

**Errors**
| Status | Meaning | When |
|---|---|---|
| 400 | Validation failed | <condition> |
| 404 | Not found | <condition> |
```

## Rules

- **Read the implementation first:** route definitions, validators, serializers, error handlers. Documented behavior must match code behavior — flag mismatches instead of documenting wishes.
- **Examples are real:** valid JSON that would actually succeed/fail, with realistic values. No `{"foo": "bar"}` filler.
- **Errors are a table** with status, meaning, and trigger condition per row — consumers code against these.
- **Auth is explicit per endpoint**, including public endpoints (say "public", don't omit).
- **Pagination, filtering, and sorting** documented when present (params, defaults, response envelope) — never assumed.
- **Versioning noted** when the API is versioned (`/api/v1/...`); breaking-change policy in one line at the top when relevant.
- No invented endpoints, fields, or status codes — `<TODO>` placeholders for unknowns. Keep prose minimal; examples carry the docs.
