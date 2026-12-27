---
title: Cold config listing evidence
status: measured locally; production tail unverified
owner: engineering
updated: 2026-12-26
---

# Platinum cold index evidence for KRTX-6161 / CompanyOS PR 15202

Outcome: real Platinum index build/persist and cold/warm directory enumeration measured on a local disk-backed BlockStore fixture. No product implementation change, commit, PR, config publish or release. No Platinum Dev/Production data used.

## Identity and revision

`bash /opt/kortix/workspace/scripts/pdev doctor` passed: session scope platinum; GitHub identity agent-kortix; push on kortix-ai/platinum; Platinum Dev API key ok; doctor ok. Only Platinum credential profile used.

`bash /opt/kortix/workspace/scripts/pdev setup --worktree cold-index-evidence` created `/workspace/platinum-cold-index-evidence` at `686c1a31197cf1d3828617dc20682ea174ece259`.

## Actual implementation

- `apps/api/src/vol/files.ts:162`: listFiles calls the host gateway ls route.
- `hosts/host-agent/internal/volgw/read.go:65`: Gateway.List loads a persisted commit index, validates the requested directory, then uses Children (nonrecursive) or Seek/Next (recursive).
- `hosts/host-agent/internal/volimg/index.go:34`: LoadIndexAt checks the decoded root cache, otherwise reads/hashes/decodes index.bin.
- `index.go:367`: Children traverses actual encoded index pages with subtree seeks.
- `index.go:540,553,767`: WriteIndex/BuildIndex/SaveIndex construct and persist the actual index.
- `hosts/host-agent/internal/volgw/gateway.go:505`: mutation finish invokes BuildIndex and appends its uploads plus index.bin.

Index construction is commit-side, not a lazy full-tree rebuild performed by each listing. A cold listing loads the already constructed root and necessary pages.

## Fixture and command

Fixture source is [`cold_evidence_test.go`](cold_evidence_test.go); executed as untracked `hosts/host-agent/internal/volimg/cold_evidence_test.go` in the worktree. It invokes production WriteIndex, SaveIndex, LoadIndexAt and Children, with actual os.WriteFile/os.ReadFile metadata persistence. No fake in-memory list handler. MemStore is embedded only to satisfy unused BlockStore methods; metadata methods are overridden to local disk, and content Get is overridden to count and error. The measured listing is index-library enumeration, not Gateway HTTP or CP/API.

Five independently built synthetic versions: 602 1-KiB file metadata entries spread over 30 top-level directories, plus root (633 index rows). Each fits one path page plus one inode page. File contents are NOT written or read. Each version changes mtime so it has distinct path-page hash. Before its cold listing, decoded root, path-page and inode-page caches are replaced with empty production weighted LRU instances. OS page cache is not dropped. Every phase enumerates root plus all 30 directories, 31 Children calls, returning 632 children in total.

```
cd /workspace/platinum-cold-index-evidence/hosts/host-agent
go test -v -count=1 -run '^TestColdConfigIndexEvidence$' ./internal/volimg
```

Output: PASS; `ok github.com/kortix-ai/platinum/hosts/host-agent/internal/volimg 0.018s`. Full raw per-run output: [`cold-index.log`](cold-index.log), preserved from scoped session `5fc73fd6-fec6-464e-9063-957207798e1e`; exit code 0. Fixture was gofmt-normalized only after that execution. Relevant production loader/listing implementation: [`index-excerpt.txt`](index-excerpt.txt), from the exact revision above.

All timings below are milliseconds, five samples:

| Phase | Min | Median | Max | Calls per sample |
| --- | ---: | ---: | ---: | --- |
| Build and persist | 1.246523 | 1.408868 | 2.394730 | 3 metadata writes; 0 reads |
| Cold load + 31 listings | 0.217857 | 0.272810 | 0.731650 | 1 index.bin read + 1 path-page read |
| Warm load + 31 listings | 0.096575 | 0.143536 | 0.586341 | 0 backend reads |

Content reads: exactly 0 in all phases. Cold index.bin load alone: 0.013149–0.046670 ms. Cold listing portion: 0.204678–0.684959 ms. Warm load alone: 0.000370–0.001102 ms.

## Limitations and 25-second SLA

The index CPU/local metadata I/O for this size does not approach 25 seconds (25,000 ms); the largest build+persist observation is 2.395 ms. This is NOT a live object-store, gateway routing, CP, auth, network, ext4 image walk, commit acknowledgment or end-to-end cold first-read SLA measurement. Synthetic entry generation precedes the timer. No fsync durability is measured. Directory shape and small metadata fit one page. OS page cache remains warm after persistence. Global decoded cache reset models a new reader, not host disk coldness.

Attempted real local MinIO: docker.io `minio/minio` pull access denied; pinned quay.io `quay.io/minio/minio:RELEASE.2025-09-07T16-13-09Z` returned 401; official `https://dl.min.io/server/minio/release/linux-amd64/minio` download returned 410. Logs retained under `/workspace/evidence/minio-*`. Thus no S3 timing claim is made. No production fault injection or config publish occurred.


## Decision

Together with the real CompanyOS HTTP characterization in `apps/api/src/__tests__/integration-config-versions-cost.test.ts`, this exercises actual cold decoded index loading rather than only an API memo reset. Neither measurement reproduces a 25-second listing stall, so no production listing change is justified. Object-store/network tail latency remains unverified; this is bounded local evidence, not proof that production listing cannot stall. KRTX-6178 tracks that deployment-specific observation separately.
