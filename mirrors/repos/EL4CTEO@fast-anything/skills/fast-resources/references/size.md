# Compare builds and estimate transfer costs

## Audit existing bytes

Use `fast_size` on a project-relative artifact. It reads files without running a build. If the artifact is missing, find the actual build output or establish that a trusted build is in scope. For a comparison, use two present artifacts, e.g. `{"artifact":"dist","compare":"dist-prior","maxBytes":50000000}`.

- Read `size.bytes`, `files`, `largest`, `duplicates` and `budget.passed`. Duplicate paths can be required. Avoid deleting files based on byte counts.
- `size.baseline.changeBytes` is current minus previous. Directory comparisons report `baseline.paths.increases` and `decreases`. Renames appear as removal plus addition. Equal sizes say nothing about content.
- Use `downloads` and `pricePerGb` together for transfer. Use `storagePerGb` and optionally `months` for storage. Supply the user's rates per decimal GB and actual currency. Downloads cover the entire period, full artifact per download, without cache hits. State assumptions before reporting estimated savings.

## Stage copies only on request

Use `fast_optimize` with an artifact and **one** operation. Omit runtime selectors, `session`, `budget` and `compare`.

| Need | Arguments |
|---|---|
| Repack supported PNG, ZIP, gzip and compressed tar files | `{"artifact":"dist","goal":"size"}` |
| Precompress web text or Wasm for negotiation | `{"artifact":"dist","goal":"size","delivery":"brotli"}` or use gzip |
| Compare Brotli sidecars with on-demand gzip | `{"artifact":"dist","goal":"size","delivery":"brotli","baselineDelivery":"gzip"}` on originals without existing .gz or .br files. The model assumes gzip level 9. |
| Minimize estimated cost | Use `goal:"cost"` and at least one nonzero rate. Include both storage and transfer prices for sidecars if both are billed. |

Check `eligible`, `changed` and `notes` for skipped or unprofitable files. Report original storage `bytes`, modeled transfer baseline `transferBaseline.bytes` when present, resulting transfer `after` and total resulting storage `storedAfter`. The staged `maxBytes` check compares `after`. New sidecars can increase storage. Read `cost.saving` and, when available, `cost.firstSavingDownload`.

The `changes` list shows up to 20 entries. Use `output` and `manifest` to locate every staged change. There is no source patch to apply. Review signatures, hashes, client decoding and integrity settings. Sidecars require server negotiation, correct `Content-Encoding`, preserved `Content-Type` and `Vary: Accept-Encoding`. Leave originals and deployment untouched.
