# Check build size and delivery cost

Use an existing project-relative build such as `dist` or `build/app.zip`. Size checks read files without running project code. Creating a missing build executes project commands and requires a trusted project and appropriate scope.

## Measure the artifact

Start with `fast_size` and `{"artifact":"dist","compact":true}` or `fast-anything size --artifact dist`. Review `size.bytes`, `size.files`, `size.largest` and `size.duplicates`. Leave duplicates in place because each path may be required.

- For growth, set `compare` to a previous build inside the project. Read `size.baseline.changeBytes`. For two directories, `size.baseline.paths` shows the largest changes by relative path. Renames count as additions and removals.
- For a cap, set `maxBytes` and check `size.budget.passed`. In CI, `fast-anything size --artifact dist --max-bytes 50000000` exits 3 over the limit. Use `fast_size` to evaluate the existing build. A cap on staged copies describes a potential result.
- Use only the user's rates. `pricePerGb` uses decimal GB. `downloads` counts full downloads of the entire artifact for the whole period. Include `storagePerGb` and `months` for storage. State cache, delivery and currency assumptions. A build transfer can exceed a page load.

## Stage smaller copies when requested

Use `fast_optimize` with `{"artifact":"dist","goal":"size"}`. For lower estimated cost, use `goal:"cost"` with the user's rates. Omit runtime commands, workload selectors, `budget` and `compare`. Choose one operation per run.

- Repack supported PNG, ZIP, `.gz` or `.tgz` files at compression level 9 by default. PNG keeps the existing filters and colors and skips interlaced or animated files. ZIP skips unsupported forms such as signed, encrypted, ZIP64 and data descriptor archives. Gzip handles a single member and keeps the original tar payload for compressed tar archives.
- Add `delivery:"brotli"` or `delivery:"gzip"` to generate sidecars for web text and Wasm. Keep the originals. The server must negotiate `Accept-Encoding`, set `Content-Encoding`, preserve `Content-Type` and include `Vary: Accept-Encoding`.

If assets currently use on-demand gzip, pass `{"artifact":"dist","goal":"size","delivery":"brotli","baselineDelivery":"gzip"}`. This model assumes gzip level 9. Use it only on original assets without existing `.br` or `.gz` files. Compare `size.transferBaseline.bytes` with `size.after`. Confirm how files are served when that changes the conclusion.

## Report transfer and storage separately

Report `size.bytes` as original storage, `size.after` as resulting transfer and `size.storedAfter` as resulting storage including extra files. If present, `size.cost.firstSavingDownload` is the first whole download count yielding a positive saving over the selected storage period. An equal bill is a tie.

Include `size.notes` and the paths in `size.output` and `size.manifest`. The result shows up to 20 changes. The manifest lists all of them. Copies stay outside the project. There is no apply step, deployment or deletion. The content check establishes decoded equivalence. Repacked files have new hashes, so review signatures, checksums and integrity attributes and test the application and release process.
