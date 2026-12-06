---
recorded: 2026-12-05T17:12:08Z
incident_date: 2026-12-05
---
# Parse each chunk of a streamed request body once, so the cost stays linear however the client splits it

**Rule:** Code that reads a request body as it streams in, and decides before the body ends, parses each chunk once. Keep the parse state between reads: the offset of the next unparsed byte and the results so far. Never join every chunk read so far and parse from the start after each read. That work grows with bytes × chunks, and the client chooses the chunk count, down to one byte per chunk. A byte bound such as `MAX_COMMAND_SECTION_BYTES` limits memory, not this work. `ReceivePackCommandParser` (`apps/api/src/git-proxy/receive-pack.ts`) is the pattern: one buffer that doubles as it fills, and each pkt-line parsed once.

**Trigger surface:** Writing or reviewing a loop that reads `request.body` or another stream and parses what it has so far: the receive-pack gate (`gateReceivePack` in `apps/api/src/git-proxy/index.ts`), a pkt-line, multipart, or upload reader.

**Incident:** 2026-12-05, found by a security review, not by an outage. The push gate joined and parsed the whole command section again after every chunk it read. A push whose section arrived in small chunks cost CPU that grew with the square of the chunk count, inside the byte bound. The PR that adds this entry parses each chunk once and keeps the bound and the 400 answers.

**Enforcement:** `apps/api/src/git-proxy/receive-pack-gate.test.ts` ("a command section sent in small chunks": 1-byte and 4-byte chunks through the route, each request within 1 s of CPU) and `apps/api/src/git-proxy/receive-pack.test.ts` (`ReceivePackCommandParser` answers, after every chunk, what one parse of the bytes so far answers).
