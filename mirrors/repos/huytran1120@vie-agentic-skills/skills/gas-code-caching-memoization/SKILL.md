---
name: gas-code-caching-memoization
description: Use for /gas-code-caching-memoization. Use when the same expensive result is computed or fetched repeatedly and you want a cache that is correct, bounded, and actually hit.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Caching and memoization

A cache trades memory and staleness risk for speed. Get the trade explicit.

## Before you add a cache

- Is the work really repeated? Log or count keys first. A cache with a 5% hit rate is just overhead.
- Is the result a pure function of the key? If not, write down what invalidates it.
- What happens when the cache is wrong? Stale prices are a bug. Stale avatars are fine.

## Pick the layer

| Layer | Example | Notes |
|---|---|---|
| In-function memo | `functools.cache`, `lru_cache`, a dict, `OnceCell`/`LazyLock` | Pure functions only. Bound it |
| In-process | LRU or TinyLFU map (Caffeine on the JVM, `moka` in Rust) | Fast, lost on restart, not shared |
| Shared | Redis, Memcached | Network hop, shared across instances |
| HTTP | `Cache-Control`, ETags, CDN | Free for clients and proxies when headers are right |
| Precompute | Materialized views, nightly tables | When reads vastly outnumber writes |

## Keys

- Include every input that changes the output: user, locale, version, feature flags.
- Normalize the key (sorted params, lowercase where safe).
- Version the key prefix (`v3:user:42`) so a schema change does not read old blobs.

## Bounds and eviction

- Always set a size or TTL. Unbounded caches are memory leaks with good intentions.
- LRU is a fine default. W-TinyLFU (Caffeine) resists scans better.
- TTL plus jitter avoids many keys expiring at the same second.

## Stampede control

When a hot key expires, many callers recompute at once.

- Single flight (request coalescing): one caller computes, others wait for it (Go `singleflight`, Caffeine's `get(key, loader)`).
- Stale-while-revalidate: serve the old value while one worker refreshes.
- Probabilistic early refresh before expiry.

## Invalidation

- Prefer short TTLs plus write-through or explicit delete on write for data that must be fresh.
- Delete after the database commit, not before, or a reader can repopulate stale data.
- For multi-step writes, consider an outbox or change-data-capture feed to invalidate reliably.

## Measure

Track hit rate, miss latency, eviction count, and memory. A cache without a hit-rate metric is a guess.

## Pitfalls

- Memoizing methods with `lru_cache` on `self` keeps every instance alive.
- Caching errors or empty results forever.
- Caching per-user data under a shared key (data leak).
- Mutating a cached object in place.

## Checklist

- [ ] Repetition measured before adding the cache
- [ ] Key includes every output-relevant input and a version
- [ ] Size bound or TTL with jitter
- [ ] Stampede control on hot keys
- [ ] Hit rate and memory visible in metrics

## Sources

- Python `functools`: https://docs.python.org/3/library/functools.html
- Einziger, Friedman, Manes, "TinyLFU: A Highly Efficient Cache Admission Policy", ACM Transactions on Storage, 2017.
- Caffeine: https://github.com/ben-manes/caffeine
- RFC 9111, HTTP Caching: https://www.rfc-editor.org/rfc/rfc9111
- Go singleflight: https://pkg.go.dev/golang.org/x/sync/singleflight
