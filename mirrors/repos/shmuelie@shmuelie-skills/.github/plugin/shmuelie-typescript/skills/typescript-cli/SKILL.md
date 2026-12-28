---
name: typescript-cli
description: Process pools, atomic caching, rate limiting, graceful shutdown, file matching, and Windows gotchas
---

When working on projects related to typescript cli patterns, apply this domain knowledge.

# TypeScript CLI Patterns — Domain Knowledge

## Process Pool Management (e.g., ExifTool)
- Spawn a pool of worker processes matching CPU count (minimum 4).
- Use a concurrency limiter (e.g., 32 concurrent operations) to avoid overwhelming the system.
- Reuse long-lived processes instead of spawning per-operation — massive perf win.
- Clean up on SIGINT/SIGTERM: kill all child processes, save state, then exit.

## Atomic Cache Writes
- NEVER write directly to the cache file — a crash mid-write corrupts it.
- Pattern: write to `.tmp` file, then `fs.renameSync()` to the real path.
- `rename` is atomic on most filesystems.
- Pretty-printed JSON adds ~40% to cache file size — use compact JSON for large caches.
- Large cache files (50MB+) cause event-loop blocking during JSON.stringify —
  this is synchronous and can take several seconds.

## Cache Versioning and Migration
- Store a CACHE_VERSION number in the cache file.
- On load, check version and migrate incrementally (v1→v2→v3).
- Separate concept: TAG_VERSION tracks "has this file been tagged with current logic".
- Store `taggedFiles` as Map<path, version> to know which files need re-tagging.

## Adaptive Rate Limiting
- Start with a base delay, increase on 429/rate-limit responses.
- Persist the current delay in the cache so it survives restarts.
- Track consecutive successes and slowly reduce delay (multiplicative decrease).
- Token refresh: attempt re-auth at most once per API call to avoid infinite loops.

## Graceful Shutdown (SIGINT/SIGTERM)
```typescript
let shutdownRequested = false;
process.on('SIGINT', async () => {
    if (shutdownRequested) process.exit(1); // force on double Ctrl+C
    shutdownRequested = true;
    await saveState();
    process.exit(0);
});
```
- Check `shutdownRequested` in processing loops to stop accepting new work.
- Save partial progress (cache offset, processed items) so work can resume.
- Second SIGINT forces immediate exit.

## File Matching Strategies (Multi-Tier)
1. **Exact CDN filename** — fastest, most reliable.
2. **ID extraction from slug/URL** — good when filenames contain deviation IDs.
3. **Normalized title matching** — fuzzy, lowercase + strip punctuation.
- For fuzzy matches, also verify file dimensions to avoid false positives.
- `extractDeviationId()`: require a digit in the ID to avoid matching English words
  starting with 'd' (download, digital, etc.).

## Windows-Specific Gotchas
- **PowerShell eats `--`** before npm sees it — all args must be positional.
- **ts-node consumes `--flags`** meant for the script — use
  `node --require ts-node/register` instead.
- **Windows Explorer** reads XP* EXIF tags (XPTitle, XPAuthor, XPComment, XPKeywords, XPSubject).
- **fs.renameSync on Windows** overwrites target instead of throwing EEXIST.
- **MAX_PATH is 260 chars** — truncate generated filenames to ~200 to leave room for path prefix.
- **MSIX App Execution Aliases (`IO_REPARSE_TAG_APPEXECLINK`) break `fs.existsSync` / `fs.statSync`:**
  Executables under `%LOCALAPPDATA%\Microsoft\WindowsApps\<exe>.exe` are 0-byte
  NTFS `IO_REPARSE_TAG_APPEXECLINK` reparse points. In Node.js/libuv,
  `fs.existsSync()` and `fs.statSync()` fail on them with `EACCES` (or
  `ENOTSUP`/`EINVAL`), causing `fs.existsSync()` to return `false` even though
  `fs.accessSync(..., fs.constants.X_OK)` and `execFile` (`CreateProcessW`)
  succeed. (Observed on Node.js v24.18.0 on `win32` for `wt.exe` and
  `winget.exe`.)
  - Probe `fs.statSync(filePath).isFile()` first.
  - On `win32`, when `statSync` throws `EACCES`, `ENOTSUP`, or `EINVAL`:
    1. Confirm `fs.lstatSync(filePath).isSymbolicLink()` (rejects directories).
    2. Call `fs.readlinkSync(filePath)` **first** so a dead regular symlink early
       in `PATH` does not shadow a valid executable later in `PATH`: if
       `readlinkSync` succeeds, validate `fs.statSync(resolvedTarget).isFile()`.
    3. Only when `readlinkSync` fails/cannot resolve an `AppExecLink` reparse
       point, fall back to `fs.accessSync(filePath, fs.constants.X_OK)`.
  - Track whether the executable resolved via the alias fallback branch (e.g.
    `resolvedViaAlias: boolean`) rather than matching parent directories with a
    regex, and avoid scanning or watching `WindowsApps` as a package or manifest
    root.
  - Restrict `PATH` entry quote/whitespace trimming to `win32` so POSIX paths
    containing leading or trailing spaces remain intact.

```typescript
import fs from 'node:fs';
import path from 'node:path';

export interface ExecutableProbeResult {
    exists: boolean;
    resolvedViaAlias: boolean;
}

const WIN32_REPARSE_ERRORS = new Set(['EACCES', 'ENOTSUP', 'EINVAL']);

export function splitPathEntries(
    pathEnv: string,
    platform: NodeJS.Platform = process.platform,
): string[] {
    const delimiter = platform === 'win32' ? ';' : ':';
    return pathEnv
        .split(delimiter)
        .map((entry) =>
            platform === 'win32' ? entry.trim().replace(/^"(.*)"$/, '$1') : entry,
        )
        .filter((entry) => entry.length > 0);
}

export function probeExecutable(
    filePath: string,
    platform: NodeJS.Platform = process.platform,
): ExecutableProbeResult {
    try {
        return { exists: fs.statSync(filePath).isFile(), resolvedViaAlias: false };
    } catch (err) {
        const code = (err as NodeJS.ErrnoException | undefined)?.code;
        if (platform !== 'win32' || !code || !WIN32_REPARSE_ERRORS.has(code)) {
            return { exists: false, resolvedViaAlias: false };
        }
    }

    try {
        if (!fs.lstatSync(filePath).isSymbolicLink()) {
            return { exists: false, resolvedViaAlias: false };
        }
    } catch {
        return { exists: false, resolvedViaAlias: false };
    }

    // Check readlinkSync before accessSync so a dead regular symlink does not
    // pass and shadow a valid executable later in PATH.
    try {
        const linkTarget = fs.readlinkSync(filePath);
        const resolvedTarget = path.resolve(path.dirname(filePath), linkTarget);
        return {
            exists: fs.statSync(resolvedTarget).isFile(),
            resolvedViaAlias: false,
        };
    } catch (err) {
        const code = (err as NodeJS.ErrnoException | undefined)?.code;
        // If readlinkSync succeeded and statSync failed (ENOENT/etc.), keep
        // dead regular symlinks rejected rather than falling through.
        if (code === 'ENOENT' || code === 'ENOTDIR') {
            return { exists: false, resolvedViaAlias: false };
        }
    }

    try {
        fs.accessSync(filePath, fs.constants.X_OK);
        return { exists: true, resolvedViaAlias: true };
    } catch {
        return { exists: false, resolvedViaAlias: false };
    }
}
```

## Common Bug Patterns
- **`??` vs `||` for empty string**: `"" ?? "default"` returns `""` (nullish coalescing
  doesn't treat empty string as nullish). Use `||` when empty string should fallback.
- **Race conditions in parallel rename (TOCTOU)**: Check existence then rename is unsafe —
  use try/catch with recursive retry on EEXIST.
- **Token refresh infinite loop**: Always cap re-auth attempts per call.
- **Symlink loops**: Use a visited-set (by inode/dev) when scanning directories recursively.
- **Pre-marking success**: Don't record a file as processed before the operation succeeds.
- **Tag cache serving stale data**: Invalidate cache entries when enrichment status changes.

## Progress and Status Output
- All progress/status output goes to stderr; stdout reserved for data.
- Windows Terminal supports OSC 9;4 for taskbar progress ring:
  `\\x1b]9;4;1;{percent}\\x07` (set) and `\\x1b]9;4;0;0\\x07` (clear).
- OSC 0/1/2 for window title: `\\x1b]0;{title}\\x07`.

## Matroska (MKV/WebM) Tagging
- Use `mkvpropedit` for native Matroska tags (no temp file needed).
- Build XML tag structure matching Matroska spec (Tag > Targets > Simple > Name+String).
- For images/other media, use ExifTool with EXIF/XMP/IPTC tag groups.
- ExifTool `-fast2` flag reads only file header — much faster for large media files.

## HTTP API Client Patterns
- **DDoS-Guard bypass**: Some APIs behind DDoS-Guard reject `Accept: application/json`.
  Use `Accept: text/css` instead — the API still returns JSON regardless.
- **Forced gzip**: Servers may force gzip compression even without `Accept-Encoding`.
  Always handle gzip/deflate/brotli decompression with `zlib` as a fallback.
- **Swagger/OpenAPI drift**: API response shapes may differ from documentation.
  Verify actual response structure at runtime — e.g., endpoint may return a plain
  array instead of the wrapper object the Swagger docs describe.
- **Cookie-based auth**: Some APIs use session cookies instead of OAuth/API keys.
  Pass via `--cookie "session=<token>"` CLI flag, set as `Cookie` header.
- **Filename-based matching**: Index content by multiple keys per item:
  1. Original filename (lowercased)
  2. Hash-based path filename (CDN storage name)
  3. Item ID as fallback (`postid:{id}`)
  Then do a single `map.get(filename)` lookup for O(1) matching.

## Node 22+/24+, Gulp, pnpm & npm Packaging Gotchas

- **Node 22+/23+ `ERR_REQUIRE_ASYNC_MODULE` with `gulp-cli`:**
  - `gulp-cli@2.3.0` attempts `require()` on `gulpfile.js` before falling back to
    `import()`. Under Node 22+/23+ `require(esm)`, top-level `await` in
    `gulpfile.js` throws `ERR_REQUIRE_ASYNC_MODULE`.
  - Fix by replacing top-level `await` with synchronous `fs.readFileSync` /
    `fs.readdirSync`, moving async reads inside task functions, or migrating off
    legacy Gulp to direct `tsc` + `esbuild`/`terser`.
- **Non-interactive `pnpm install` in CI and agent shells:**
  - `pnpm install` can hang on an interactive prompt when recreating
    `node_modules`. Always set `CI=true` (e.g., `CI=true pnpm install --frozen-lockfile`)
    for deterministic non-interactive execution.
- **Prefer `package.json` `"files"` allowlists over `.npmignore`:**
  - Globs in `.npmignore` (for example `dist/*.js.map`) can accidentally strip
    `dist/*.min.js.map` or sibling distribution files. Replace `.npmignore` with
    an explicit `"files"` array in `package.json` and verify the exact tarball
    contents with `npm pack --dry-run`.
