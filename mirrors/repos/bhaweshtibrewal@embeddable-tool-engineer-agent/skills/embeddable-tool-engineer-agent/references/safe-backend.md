# Safe backend for a public tool

## Anonymous writes

- The anonymous role has no direct insert or update rights on lead tables.
- One database function takes the payload, validates each field, then inserts or updates by a natural key.
- The function runs with its owner's rights, sets an empty search path and names every table in full.
- The anonymous role may only execute that function.
- Access rules on a table must never query the same table, or every query can fail in a loop.

## Model proxy

```text
browser -> POST /api/summarise -> server route
  1. reject bodies over the size limit
  2. rate limit per visitor (IP plus a cookie id)
  3. check the daily spend cap; refuse politely when reached
  4. call the model with the server-held key
  5. return only the fields the page shows
```

## Lead record

Store: the fields, the consent text shown, the time, the tool page, the host site and whether a one-time code was
confirmed. Nothing else.

## Live settings

If an admin edits settings that the tool reads, re-derive any state seeded from those settings when they arrive late.
State seeded once at first render will not update by itself.
