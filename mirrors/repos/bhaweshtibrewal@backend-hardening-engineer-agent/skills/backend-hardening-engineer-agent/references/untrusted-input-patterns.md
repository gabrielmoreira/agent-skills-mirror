# Untrusted input patterns

Use this when the backend reads requests, headers, paths, bodies or files it did not write. Each pattern names the
bug, the rule and the test that proves the fix. Every number is a default to tune in `.crew/backend-hardening-engineer-agent.md`.

## 1. Linear-time readers (no regex blow-ups)

- Keep every repeat bounded and never nest or overlap quantifiers (`(a+)+`, `(a|a)*`).
- Never build a regular expression from request data or from text inside a repository you scan.
- Apply size caps while you generate or collect matches, not after.
- Long loops over input check a deadline on each pass and stop when it is reached.
- Test: feed a hostile payload (default 50 KB of the worst-case pattern) and assert it finishes inside a time budget
  (default 200 ms). Automated review tends to find this class again in each new piece, so the test stays in the suite.

## 2. One parse, used twice

- The code that serves a request must use exactly the parse the security check looked at.
- Build the app's view from the check's own parse. Never parse the raw input a second time.
- When the platform parses first, inspect the platform's parsed result instead of your own copy.
- Any error while building the inspection view means the request is uninspectable. Refuse it; never pass it.
- Never join several views into one string and then cut it to a length. The cut hides the tail from the check.

## 3. Worker pools and permits that never fail open

- When a pool or semaphore is full, run the security check inline. A full pool must never skip it.
- On a timeout, cancel the hung worker and release its permit.
- Release the permit when a worker fails to start, too. A leaked permit slowly turns every check into a skip.
- Add one asserting test per path (full pool, timeout, failed start). A green suite proves nothing about a path no
  test drives.

## 4. Repeated headers

- Read every value of a header that can repeat, not the first value and not a joined string. A second line can hide
  a bad token behind a good one.
- Skip empty values before you hash or parse them, so the helper does not throw and fall through to allow.

## 5. Canonical paths on both sides

- Canonicalise the request path and the rule path the same way before any match: repeated slashes, case (a
  configurable sensitivity), `;param` segments, dot segments, encoded dots such as `%2e`, backslashes and HEAD
  treated as GET.
- Write one failing test per form first, then make it pass.

## 6. Request body rules

- A body over the read limit gets 413. An unknown content encoding gets 415.
- Treat a binary content type as a hint only and sniff the whole read.
- Parse multipart strictly. On any ambiguity, refuse.
- Read and upload caps are project settings (defaults: 1 MB body, 10 MB upload).

## 7. Security event strings stay valid

- After you truncate a user agent, method or path for a log line, it must still be valid UTF-8 (or ASCII where the
  sink needs it). Otherwise the JSON encode for the log or event feed fails and the event drops out with no error.
- Check lossy decoding in every language the service uses, and test with a multi-byte character at the cut point.

## Report

Add each fail as `FILE:LINE | severity | problem | fix`. Patterns 1 to 3 are Critical when the check guards access or
money, because each one turns a check into a silent allow.
