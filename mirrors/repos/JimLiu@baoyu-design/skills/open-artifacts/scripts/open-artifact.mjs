#!/usr/bin/env node
/**
 * The entry runtime folders had before Open Artifact was renamed Open Artifacts (0.22 and earlier). Kept for them:
 *
 * - the harness-kit and daemon of 0.22, still inside the adapters and plugins people installed then, start a runtime
 *   by running `<runtime>/scripts/open-artifact.mjs`, so this folder stays a runtime they can pick and start;
 * - `@open-artifact/cli` 0.23.0, the last release under the old npm name, installs this file as the `open-artifact`
 *   command.
 *
 * It runs `open-artifacts.mjs` beside it, as if that had been started. scripts/legacy-runtime.mjs lists it; remove both
 * when no supported adapter carries a 0.22 harness-kit.
 */
import { fileURLToPath } from 'node:url';

// What an older caller set by the old names (OPEN_ARTIFACT_HOME, OPEN_ARTIFACT_HARNESS, …), under the names this
// runtime reads; a new name already set wins. The variables that point at a runtime's own pieces are left out: the
// launcher points them at this runtime's vendor/, not at the older caller's.
const OWN_PIECES = new Set(['DAEMON_BIN', 'SHELL_DIR', 'HOME_DIR', 'BUILTIN_TYPES', 'HARNESS_PROFILES']);
for (const [name, value] of Object.entries(process.env)) {
  const match = /^OPEN_ARTIFACT_(.+)$/.exec(name);
  if (!match || OWN_PIECES.has(match[1]) || process.env[`OPEN_ARTIFACTS_${match[1]}`] !== undefined) continue;
  process.env[`OPEN_ARTIFACTS_${match[1]}`] = value;
}

// The launcher, and the daemon it runs, read their own path from argv[1]: they see the one they would be started as.
const launcher = new URL('./open-artifacts.mjs', import.meta.url);
process.argv[1] = fileURLToPath(launcher);
await import(launcher.href);
