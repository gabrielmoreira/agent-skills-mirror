---
recorded: 2026-12-04T04:44:38Z
incident_date: 2026-12-04
---
# Before adding a name to what code imports from a module, update every test fake of that module that lists names, and label the PR test

**Rule:** When code starts to import a new name from a module, run `git grep -n "mock.module('.*<module path>'"`. Add the name to every fake that lists names, or make that fake spread the real module (`...await import(...)`) when the test may load it. Then add the `test` label to the pull request. A pull request into `dev` runs no CI, and a Mac refuses the `packages` lane, so the label is the only way to run it before the merge. A phase pull request that collects many sub-PRs always gets the label: tests that read the whole tree (module fakes, `unit-no-top-level-await`) fail only in the lanes. This updates the procedure of the 2026-09-29 entry ("run the packages lane before merging"), which named a lane that no longer runs on its own.

**Trigger surface:** A change, or a phase pull request that collects many, adds a named import from a module that tests fake with `mock.module` (`projects/surface`, a hooks module in `packages/ui`). The failure is `SyntaxError: Export named '<name>' not found`, printed as `# Unhandled error between tests` in a file the change never touched (the 2026-08-27 entry).

**Incident:** 2026-12-04. Phase PR #13666 (112808bfec) made `channels/slack/selection.ts` import `configReaderAt` and `files/project/config-version.ts` import `fileListQueryOptions`. `channels/telegram/plan.test.ts` and `explorer-listing.test.tsx` fake those modules with name lists, so both files failed to load. The `packages-api` and `packages-rest` lanes on `dev` were red from the merge until the fix (run 47266284705). The explorer test's fake also replaced `fileListKeys` with a partial object, so the spread alone was not enough. The same PR added `__tests__/helpers/config-volume-readers.ts` with 12 top-level `await import` lines, which `unit-no-top-level-await` refuses. The PR's checks ran each file that covers the change, and none of these three.

**Enforcement:** None yet. The nightly `Tests` run on `dev` caught it after the merge. The enforcer to build: a T0 check that lists the names a diff newly imports from each module and fails when a `mock.module` fake of that module lists names without one of them.
