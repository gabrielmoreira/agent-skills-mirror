---
name: log-message-writer
description: Write structured log lines/messages (level, event, context fields, correlation ID) without PII or secrets. Use when the user asks to "write log messages", "logging statements for...", "structured logging", or needs log copy for code/instrumentation.
metadata:
  namespace: logging
  topic: log-message-writer
---

# Log Message Writer

Logs are for the on-call engineer at 3am: searchable, leveled, contextual. Output **only** the Markdown with the log statements/lines.

## Format

```markdown
| Level | Event | Message template | Fields |
|---|---|---|---|
| INFO | `order.created` | `order created` | `order_id`, `user_id`, `correlation_id` |
| WARN | `payment.retry` | `payment retry {attempt}/{max}` | `order_id`, `error` |
| ERROR | `payment.failed` | `payment failed after {attempts} attempts` | `order_id`, `error`, `correlation_id` |
```

Code form (adapt to the stack's logger):

```text
logger.info("order.created", order_id=..., correlation_id=...)
logger.error("payment.failed", order_id=..., attempts=..., error=str(exc))
```

## Rules

- **Level by actionability:** ERROR = needs human attention now; WARN = degraded but handled; INFO = significant business events; DEBUG = developer detail (off in prod). Never log everything at INFO.
- **Event names are stable identifiers** (`order.created`, past-tense dotted) — messages can change, event names are queried/alerted on. Never embed variable data in the event name.
- **Context as fields, not string interpolation** where the logger supports it (structured logging): IDs, counts, durations as named fields. Correlation/trace ID on every line in a request.
- **No PII/secrets ever:** no passwords, tokens, full emails/cards, or request bodies with sensitive data. Hash/mask when an identifier is unavoidable — flag it.
- **Errors carry the exception** (`error=str(exc)` + stack where the logger supports it), not just "failed".
- **No invented events/fields:** derive from the actual code paths; `<TODO>` placeholders for unknowns.
- Keep the set minimal: log decisions and failures, not every function entry.
