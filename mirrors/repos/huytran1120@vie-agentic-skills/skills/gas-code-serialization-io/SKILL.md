---
name: gas-code-serialization-io
description: Use for /gas-code-serialization-io. Use when time goes to parsing, serializing, reading files, or many small writes, and you want batching, buffering, faster formats, zero-copy, and sensible compression.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Serialization and I/O throughput

## Measure the split

Is it the format (CPU in parse and encode) or the I/O (syscalls, disk, network)? A CPU profile with time in `json` or `serde` means format. Time in `read`, `write`, `fsync`, or off-CPU means I/O.

## I/O fixes

- **Buffer.** Unbuffered small writes cost one syscall each. Use buffered writers (`BufWriter`, `bufio`, `io.BufferedWriter`).
- **Batch.** One bulk insert instead of 10,000 single inserts; `COPY` in PostgreSQL; multi-get in caches; pipelining in Redis.
- **Stream.** Process records as they arrive instead of loading the whole file. Constant memory, earlier first result.
- **mmap** for random access to large read-mostly files. Not a free win for sequential reads.
- **fsync with intent.** Durability costs. Group commits instead of fsync per record when the semantics allow.

## Format fixes

| Need | Options |
|---|---|
| Faster JSON, same format | simdjson, orjson (Python), `serde_json` with typed structs (Rust), System.Text.Json source generators (.NET) |
| Schema, compact, cross-language | Protocol Buffers, FlatBuffers, Cap'n Proto, Avro |
| Zero-copy reads | FlatBuffers, Cap'n Proto, Apache Arrow IPC |
| Columnar analytics | Apache Parquet, Arrow |

Typed decoding into structs is usually much faster than building generic dynamic trees.

## Compression

- Fast codecs (LZ4, Snappy, Zstandard at low levels) often make network or disk I/O faster overall. Zstandard has a wide speed versus ratio range.
- High compression levels are for archives, not hot paths. Sweep levels and measure end to end.

## Pitfalls

- Logging in hot paths: formatting and writing logs can dominate. Use levels and structured, lazy logging.
- Base64 or JSON for large binary blobs. Send binary.
- Reading a file per item inside a loop.

## Checklist

- [ ] Format versus I/O split measured
- [ ] Writes buffered and batched
- [ ] Streaming for large inputs
- [ ] Format and compression chosen from a sweep on real data

## Sources

- Langdale and Lemire, "Parsing Gigabytes of JSON per Second", VLDB Journal 28, 2019; simdjson: https://simdjson.org/
- Protocol Buffers: https://protobuf.dev/
- Apache Arrow: https://arrow.apache.org/docs/
- Zstandard: https://facebook.github.io/zstd/
- PostgreSQL `COPY`: https://www.postgresql.org/docs/current/sql-copy.html
