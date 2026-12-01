# Changelog

## Unreleased

## 0.4.0

- `span` returns the first and last timestamp.
- `nearest` no longer overflows when timestamps lie far apart.

## 0.3.0

- `count_between` counts the timestamps in a half-open range.
- Breaking: `locate` returns `Ok(None)` instead of an error when the time is
  earlier than every timestamp.
