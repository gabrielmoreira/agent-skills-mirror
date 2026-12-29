# The `ok` oxlint rules

Look up the rule in your lint message here for exceptions and cases to check by hand.
For a new check, start at [Adding a new rule](#adding-a-new-rule).
For comment policy, see [no-comments](../no-comments/README.md).

## Convention

OpenKnowledge uses [oxlint JS plugins](../../PRECEDENTS.md#custom-lint-enforcement) for custom lint so the same rule can flag a mistake in the editor and in CI.
`pnpm run lint:oxlint` fails even on a warning.
Look up the rule name in [rules/](rules/) for the exact check and in [the fixtures](__fixtures__/) for examples.
For a file you expected the rule to check, look at [selection and scope](#3-scope-it-if-it-is-not-workspace-wide).

## Suppression

**A file-wide suppression tracks violations that predate the rule.**
Never add `// oxlint-disable ok/<rule-name> -- <reason>` to opt a new file out.
For a one-off exception the rule allows, put `// oxlint-disable-next-line ok/<rule-name> -- <reason>` immediately above the reported line.
Name the rule and give the reason after `--` every time.
In JSX, put the reported attribute on its own line or put `// oxlint-disable-line ok/<rule-name> -- <reason>` after the tag name for a report on the tag.
For a directive on text, see [no-empty-jsx-expression](#no-empty-jsx-expression).

To find the remaining direction and raw control exceptions, run this from the OpenKnowledge root.

```sh
rg -n -g '*.tsx' 'oxlint-disable(-next-line|-line)?[ \t]+.*\bok/(no-physical-direction-utility|no-raw-html-interactive-element)\b' packages
```

Read the rule names before `--` and check [scope.mjs](scope.mjs) for production files.

### Exceptions counted by tests

For document names, UUIDs, executable bits and the two [API catalog rules](#no-hand-kept-operation-list), a new exception needs review.

1. Check the rule's section below to see whether the exception applies.
2. Use the next-line form with a reason longer than 20 characters.
   The formatter may put a conditional's `?` or `:` before the comment.
3. Update the file and count in `EXEMPT_SITES`, for document names and UUIDs in `tests/<rule-name>.reads.mjs` and for the API rules in the table they share in `tests/`.
   The public repository doesn't have that shared table: there, name the rule, the file and the new count in your pull request.
   For executable bits, see [the writer review](#no-unchecked-executable-bit-write).
4. When the exception goes away, remove the directive and lower the count in the same change.

## Rules

### `no-sentinel-signal-target`

**A pid can belong to somebody else by the time you signal it.**
Review ownership even in tests and even when lint passes.
Never suppress a sentinel target or substitute a number for a missing pid.
`process.kill(pid, 0)` probes for a process without sending a signal.
On POSIX, `kill(0, sig)` with a nonzero signal reaches the caller's whole group.

- Signal the `ChildProcess` you started or its own pid, checking in the same turn that it hasn't exited.
  Use `-child.pid` for its group only if you started it detached.
- After the leader exits, a supervisor may signal the group only while a live watcher started inside the group still holds its id.
  Never signal the group once that lifeline closes or is released.
  Only the lifeline itself may end its own group with `kill -s KILL 0` when its owner disconnects without releasing it.
  In [ACP terminals on macOS and Linux](../../packages/server/src/acp/terminals.ts), only the lifeline signals after exit.
  The ACP lifeline sends `kill -s TERM 0` first and waits two seconds, unless the supervisor already sent the group SIGTERM while the leader ran and waited that grace.
- A pid from a file, stdout or `ps` alone is never enough, even if `isValidLockPid` accepts it.
  Ask the owner to stop the process or report it.
  For a process you started and recorded with its OS start time, read that time again immediately before each signal and send nothing unless it still matches.
  For `server.lock`, ask the server to retire or use [runStop](../../packages/cli/src/commands/stop.ts).
  Only `runStop` may signal a server through its lock, after retirement failed to stop it and `assessLockHolder` confirmed the lock writer immediately before each signal.
  A server still draining at the deadline requires `--force`, which never waives the identity check.

### `no-unchecked-executable-bit-write`

A change to the executable bit can make a file runnable on every synced computer.
Only a bound folder's sync client may request a change, including clearing the bit.
[boundFolderEvidence](../../packages/server/src/folder-sync/admission.ts) must confirm the current binding for the principal on a bearer from a configured Desktop OAuth client, without a session cookie.
A Cloud upload or agent command cannot grant that permission.

Before approving a writer, trace the bit even at an existing exemption.
An exec overwrite or a version restore keeps the file's existing bit.
An exec import keeps the catalog bit only when replacing a document deleted in the same request.
Other exec imports, copies and duplicates start non-executable.
Without a verified request or a bit to preserve, write `false`.
For a new [counted exception](#exceptions-counted-by-tests), name the bit's source in the reason.
Update `SANCTIONED_SITES` in [the test](tests/no-unchecked-executable-bit-write.test.mjs) and, for a new file, `SANCTIONED_WRITERS` in [the read declaration](tests/no-unchecked-executable-bit-write.reads.mjs).

### `no-atomic-temp-prefix`

Even the temporary file of a user's `SKILL.md.tmp.backup` shares the prefix `SKILL.md.tmp.`.
Pass the target basename to [isAtomicTempOf](../../packages/core/src/util/atomic-temp-path.ts) so long names shortened on disk still match.
A filename match alone cannot tell you who owns the file, how old it is or whether a write is still in progress.

### `no-unconverted-git-pathspec`

A file called `:!bang.md` can silently exclude files from a Git operation.
Use `pathspecArgs` once for every list of file paths in a pathspec position, even where the original command omitted `--`.
Keep `--` with plain file names for `git mv` and `git update-index --force-remove`.
The rule also fires on an array with a bare `'--'` that goes to another program.
There `pathspecArgs` would put `:(literal)` into the names, so use a [next-line exception](#suppression) instead.
**`git update-index --again` takes pathspecs** even though `NON_PATHSPEC_VERBS` covers the whole verb.
Don't combine `pathspecArgs` with `--literal-pathspecs` or `GIT_LITERAL_PATHSPECS=1` because Git then looks for a file whose name includes `:(literal)`.
If your environment sets that variable, restore parsing per invocation with `git --no-literal-pathspecs` or `GIT_LITERAL_PATHSPECS=0`.

### `no-document-name-guess`

`foo.md` and `foo.mdx` can coexist, as can `README` and `README.md`.
Use `idForPath` for the exact stored path or `pathForId` for the reverse lookup and return not found on a miss.
A default extension for a page someone names at creation or a search key that leaves the result's path intact can justify a [counted exception](#exceptions-counted-by-tests).

### `no-config-dir-literal`

A hardcoded directory can leave one process writing settings where another never looks.
Retired names are only for recognizing or moving old data and reserving those names, including case variants.

### `no-doclog-bypass`

After pruning, the highest remaining `seq` can give the wrong document head.
DocLog alone owns `doc_log_state`, head reads and inserts of updates and keyframes, including their chunks.
Seed tests through DocLog unless the test needs a state it would refuse or one that predates it.
A new helper that has to write around DocLog needs two entries, in the same order: its path excluded in [`scope.mjs`](scope.mjs) and listed in [`LOG_SEEDING_HELPERS`](tests/no-doclog-bypass.test.mjs).

### `path-conditional-map-driven-origin`

The server observers recognize their own writes by object identity.
A copy of `OBSERVER_SYNC_ORIGIN` with the same fields can send a change back through the observers.
For a session write, check [the paired write contract](../../packages/server/src/paired-write-enforcement.test.ts) before choosing the origin.

### `no-personal-settings-store-import`

Only the background process may write `settings.yml` and saved themes on behalf of the app.
Writing a personal preference straight to disk can look like success while the signed-in account still supplies the old value.
Device settings stay on this computer but share the same file and writer.

### `no-personal-settings-startup-reader-import`

Desktop main's [`personal-settings.ts`](../../packages/desktop/src/main/personal-settings.ts) and the CLI's [startup settings module](../../packages/cli/src/settings-at-start.ts) need values before the background process can answer.
`readSettingsAtStart` is a read-only exception for those modules.
Use the background process for live values and refuse any extra direct reader.

### `no-raw-browser-storage`

Many brains and accounts share the same `localStorage`.
Choose the [scope](../../PRECEDENTS.md#project-and-account-scoping-for-renderer-storage-names) by what should disappear together, including the account for a person's Cloud data.
Never suppress this rule or add direct access outside the accessor, even in a listed file.
For another use of a name already stored there, call the existing local function again.

1. From the OpenKnowledge root, run `OK_BROWSER_STORAGE_COUNT_EVERY_SITE=1 pnpm exec oxlint <file>` to count direct accesses in a [listed file](browser-storage-exemptions.json).
   This shows sites without comparing them to the pull request base.
2. If the file was already over its count, combine two accesses behind one local function for each excess site.
   Moving a scoped name to [the accessor](../../packages/app/src/lib/browser-storage/web-storage.ts) changes the stored key, so move all readers and writers together.
   An app-wide name can move on its own.
3. Move entries with renamed or split files and lower each changed entry to the actual count.
   Remove the entry at zero and never increase the total for existing storage kinds.
   When the list empties, remove it together with its uses in the rule and upstream check.

The rule also refuses the IndexedDB cursor directions `nextunique` and `prevunique`, in listed files too.
Safari 26 fails to open one where nothing would be found ([WebKit/WebKit#69619](https://github.com/WebKit/WebKit/pull/69619)), and no engine our tests run in shows it.
Remove this case when Safari 26 is no longer supported.

Review storage a dependency writes under its own names separately.
1. When the accessor gains a storage kind, add it to `RAW_BROWSER_STORAGE` in [browser-storage-forms.mjs](browser-storage-forms.mjs) with fixture cases in the same change.
2. Move all existing uses in that change or get the gate owner's approval for a one-time exception before admitting them.

### `no-runtime-profile-capability-proxy`

A folder host and a Cloud host can both be `store-backed` while only the folder host offers local files.
A readiness check may need to know whether a window has a brain runtime.
In [the allowlist](runtime-profile-capability-allowlist.mjs), explain the need for the host kind or name the ticket for the missing advertisement and remove the entry when the need ends.

### `no-workspace-role-parse`

A workspace can become read-only without anyone's role changing.
Approve a role reader only for display or work on another person's row.
Keep the result local so no other module can use it to decide the viewer's permissions.
For wording alone in a file that also controls access, mark only the reader imports with [next-line reasons](#suppression), as in `WorkspaceMembersSection.tsx`.
Remove a `WORKSPACE_ROLE_READING_MODULES` entry when the module stops reading roles.

### `no-direct-capability-read`

Even a refused action has an entry in a public reply.
Pass the whole capabilities object to the matching reader and use `assignableRolesOf` for the roles a member can be assigned.
An internal boolean like `canEdit` is a separate case.

### `no-handler-permission-refusal`

An outsider must get the same 404 for a hidden workspace or invitation as for a missing one.
A member denied by the role gets 403 with the capability's reasons.
Declare the permission on the route so the control-plane scope guard makes that decision.
Checking credentials, rechecking under a transaction lock and mapping a service refusal are separate jobs.

### `no-raw-uuid-validator`

Treat resource IDs as opaque, including in route normalization.
Use `isResourceId(kind, value)` when you need to check the prefix and shape.
For a token compared as a UUID without looking up a resource, use the named schema in [resource-ids.ts](../../packages/core/src/resource-ids.ts).
Only when there's no such schema, explain why the token stays a UUID in a [counted exception](#exceptions-counted-by-tests).

### `no-hand-kept-operation-list`

An operation can fall out of a policy on rename even if each `operationId` comparison lives on a separate line.
For a [counted exception](#exceptions-counted-by-tests), explain what the list decides and why the route metadata can't say it yet.

Refresh the generated catalog for this rule and [no-hand-written-api-path](#no-hand-written-api-path) from the OpenKnowledge root.

1. Run `pnpm --dir packages/core run api:snapshot`.
2. Then run `node lint-plugins/ok-rules/api-catalog-generate.mjs` because the snapshot leaves the lint catalog untouched.

### `no-hand-written-api-path`

A correct `route.path` can still be paired with the wrong method or body.
Use the typed client to make the request.
A [counted exception](#exceptions-counted-by-tests) must explain why this call can't use its contract yet.

### `no-raw-time-parse`

Text order puts `…44.5Z` before `…44Z` even though the first instant is half a second later.
When adding a new API time, check [API_TIME_FIELDS](rules/no-raw-time-parse.mjs) and add the name if it isn't covered.
Convert an incoming instant once with `toDate` at the handler boundary even if a local alias hides the field from lint.
Name numeric epoch values with their unit, such as `retryAtMs`.
A calendar date in frontmatter has no time of day to convert.

### `no-app-core-barrel-import`

Find the module behind an import from `'@inkeep/openknowledge-core'` in [core's index](../../packages/core/src/index.ts).
A test can import the barrel, but its mocks have to target the subpath production uses.

For a missing module subpath, work in `packages/core/`.

1. Add the module under `exports` in `package.json` with `@inkeep/source`, `development` and `default` in that order.
   Name the subpath after the path under `src/` without the extension or a final `/index`.
2. Add the source to the shared `entry` in `tsdown.config.ts` under the flat output name used by `default`.
3. Import the subpath in [module-subpaths.test.ts](../../packages/core/tests/contract/module-subpaths.test.ts) and add it to `MODULE_SUBPATHS`.
   A module that only the `public-api` barrel exports also needs its key in the list there that selects `publicApiBindings`, or the test compares it with the wrong barrel.
   Modules of the server and other packages with a barrel of their own have their own map in that file.
4. Re-export its types from [subpath-types/consumer.ts](../../packages/core/tests/contract/subpath-types/consumer.ts) so `typecheck` checks the subpath against source.

For a `.css` or `.woff` asset, set only `@inkeep/source` and `default` to the same file under `src/` and skip steps 2 through 4.

### `require-windowshide-on-spawn`

**A GUI program can start with its first window hidden** if you hide the console.
To start one whose window must show, use `startsGuiApp: true` with `spawnDetachedScrubbed` or `spawnDetachedScrubbedAndWait` in [detached-spawn.ts](../../packages/cli/src/utils/detached-spawn.ts).
To start one directly, set `windowsHide: false` and name the executable in a [next-line exception](#suppression).
For a command that runs only on macOS or Linux, keep the harmless flag or explain in a next-line exception why it never runs on Windows.
For an injected function also called `spawn`, explain in a next-line exception why it isn't `node:child_process` and check the real adapter.

### `no-blocking-error-box`

A Linux error box hidden behind the Project Navigator can leave the user waiting at “Opening” indefinitely.
There is no exception after `app` is ready.
Use a separate startup reporting path before `ready` since on Linux `showErrorBox` can just print to stderr.
Give `showErrorDialog` a live parent when one is available.

### `no-native-renderer-dialog`

Desktop uses the renderer in `packages/app`, so the browser dialog rule applies there too.
Native Electron dialogs belong to the main process and have [their own constraints](#no-blocking-error-box).

### `no-raw-route-hash-construction`

A browser can leave `#`, `?` and `%` untouched in a fragment, so a working link can silently open the wrong page.
[doc-hash.ts](../../packages/app/src/lib/doc-hash.ts) owns the `#/` prefix even for a route query.
`app-route.ts` moves already encoded routes between address forms.

### `no-raw-route-hash-access`

Write addresses through [app-route](../../packages/app/src/lib/app-route.ts) or the router. Calling `pushState` directly leaves the router without an index for Back. The [history rule](../../oxlint.config.ts) catches property access, but misses a method destructured from `history`.

On the Cloud web a fragment can identify a heading on the current page.
Pass an internal route through [routeHref](../../packages/app/src/lib/app-route.ts) before `window.open` or a new tab can reopen the same page.
For `ok/no-raw-route-hash-access` on code that also opens file URLs, see [asset dispatch](../../packages/app/src/editor/asset-dispatch/dispatcher.ts).

### `no-bare-text-beside-conditional`

Browser translation can replace a text node that React still expects to insert beside or remove, causing `NotFoundError`.
A label component that returns bare `<Trans>` can leave that text beside a conditional in its caller.
Give the label its own `<span>` even across that component boundary.

For a sentence with an optional ending, give each complete sentence a wrapper keyed by state.
With the same tag and key, React can reuse the wrapper and still replace the text inside it.
Even an update that doesn't crash can leave old words visible when React writes to a detached node.
[installTranslatedPageTextGuard](../../packages/app/src/lib/translated-page-text.ts) depends on Chrome's translation marker and can't protect a reader whose extension never sets it.
Reproduce the replacement with [translateTextLikeChrome](../../packages/app/src/test-utils/browser-translation.test-helper.ts) in a browser test.

### `no-unwrapped-user-facing-string`

For a menu defined at module scope, resolve its `msg` descriptors with `t` in a component that calls `useLingui()` so the labels change when the language does.
Check single-word JSX labels like “Save” by hand because they look like brand names to lint.
Translate toast copy in `src/editor` too, since the app displays those notices outside the editor.
Desktop main's native menus use `main-i18n.ts` because the app's Lingui extraction doesn't read main.

### `microcopy-ellipsis`

Reserve `…` for actual truncation and native macOS menu items that open another surface.
A progress label like “Loading” takes no ellipsis, even in CLI output.

### `microcopy-length`

Leave out help text when the label, options and value already tell the reader what to do.
A section description doesn't have the field's word budget.
For copy passed through props, run `pnpm run report:long-strings` from the OpenKnowledge root.
It reports length only, so look for a closing period yourself.
To limit the report to settings, add `--path src/settings` relative to `packages/app`.
Check each result where it's rendered because the English catalog can't distinguish a tooltip from body text.

### `no-raw-error-toast`

Translating the sentence around an error leaves the error itself untranslated.
Check rich notices by hand, including JSX fragments and values passed through `renderLocalizedMessage`.
If lint flags already translated copy named `error`, call it `errorCopy` or explain the exception on the line above.

1. When clearing the skill backlog, check the notices for opening, listing, deleting, saving, importing, duplicating and updating skills, including partial updates.
   Look for `readFailureText` in `use-open-skill.ts` and `detail` in `SkillBulkDeleteDialog.tsx`, `SkillFileViewer.tsx`, `SkillPluginBundleDialog.tsx` and `skill-actions.tsx`.
2. Give each failure a localized reason and the appropriate next step.
   Put technical detail behind Show details or in Report a bug.
3. Only then remove that file's backlog entry or suppression.

### `no-themeless-pierre-diff`

The [theme shim](../../packages/app/src/lib/pierre-theming-themes-shim.ts) ships no fallback themes, so a missing theme can leave the pane blank.
A split diff puts the sides in separate trees and can make the stepper count more changes than it can reach.
Check the rendered theme, and for a diff the unified layout, as in [ActivityPanelDiffView.browser.test.tsx](../../packages/app/src/components/ActivityPanelDiffView.browser.test.tsx), even for renderers outside the lint rule.

### `no-fixed-palette-color`

Check [theme colors](../../packages/app/DESIGN.md#colors) even in class maps and helpers.
Use matching status text on a status tint, including explicit hover text and dark hover fill on a `ghost` button.
For a row with body text, signal status with a border and an icon or title because a tinted fill can lose contrast in another theme.

### `no-physical-direction-utility`

Keep `left-1/2` paired with `-translate-x-1/2` for centering because the translation keeps pulling the same way in right-to-left layouts.
`inset-x-*` already uses the inline axis.

To clear a backlog file, do what its header says and check the layout in a right-to-left locale.
Look at borders too: the rule doesn't report `border-l` or `border-r`, and they stay on their side.

### `no-raw-html-interactive-element`

For a field that should look like text until focus, use `PLAIN_FIELD_CLASS` with `Input` or `Textarea`.
A hidden file picker or a control drawn by another library can require a raw tag.
Explain that one tag with a [line directive](#suppression), never a file header.

### `no-empty-jsx-expression`

Don't move a comment between `<` and the tag name because TypeScript can reject it.
Keep comment braces only for a single `biome-ignore` that needs to precede the opening tag or one `oxlint-disable-next-line` directly before JSX text.
A lone `oxlint-disable-next-line` can also precede an element whose first child is text.
Place the next-line directive immediately above the reported line.

### `no-nested-card`

A card rendered by another component can still sit inside the outer card.
A card shown in a dialog portal renders outside it.

### `no-inline-settings-text-input`

Keep the value in the row and the input in the dialog even when a child component hides the input from lint.
A popover doesn't count as an edit dialog with Save and Cancel.

### `settings-nav-button`

Use a TanStack Router `Link` in `SettingsNavButton`'s `render` so people can Cmd-click into a new tab even when a click handler would reach the same page.
An outside link styled as a button uses `SettingsBrowserLink` with an up-right arrow.
A button that opens a dialog has no navigation icon.

### `no-adjacent-primary-buttons`

Check the visible row even when separate components or conditions hide the pair from lint.
Two primary actions must never sit side by side.

### `primary-sibling-variant`

Apply the [button typography rule](../../packages/app/DESIGN.md#buttons-beside-a-primary) to buttons visible together, including rows built from props or variants chosen at runtime.
A dialog footer already sets monospace capitals.
When the primary deliberately uses regular type, its neighbors match.
An icon-only action keeps `ghost`.

### `destructive-action-variant`

A Leave button that opens a confirmation uses `outline-mono`.
The Leave confirmation takes the destructive treatment.
A trash icon alone stays `ghost` with an accessible label.

### `no-hand-rolled-spinner`

Use `<Button pending>` for an action in progress. Give a standalone `Spinner` an `aria-label` naming what is loading. Leave one beside text, or one that marks a background refresh of what is already shown, silent.

Slowing `animate-spin` still leaves a loading indicator that can spin through reduced motion.
For a rotation unrelated to loading, put the class attribute on its own line with a [next-line reason](#suppression) immediately above it.

### `require-reduced-motion-guard`

Reduced motion also applies to animations driven by timers, JavaScript, canvas or CSS that lint can't check.
Follow [Reduced motion](../../packages/app/DESIGN.md#reduced-motion) for those guards and the Chromium check.

### `require-lazy-with-preload`

Use `lazyWithPreload` even in tests under `packages/app/src` so the browser harness can account for a cold download.
The [browser harness](../../packages/app/tests/foundation/browser-lazy-preload.ts) can wait for a render's pending loads when an async query reaches its timeout.
For a Suspense fallback or a failed chunk, control the download in the test as in [stale chunk recovery](../../packages/app/tests/foundation/stale-chunk-recovery.browser.test.tsx).
Keep production loads deferred until render or an explicit preload.

### Playwright fixed waits

A delay that gives the UI time to catch up can still expire under load.
See [the config rule's cases](../oxlint-config-bans.test.mjs).

### `playwright-prefer-to-have-count`

Converting “at least three” to `toHaveCount(3)` would reject four.
Keep the comparison inside `await expect.poll(() => locator.count()).toBeGreaterThanOrEqual(3)` for that case.

### `no-hand-rolled-test-file-suffix`

Keep this scanner rule aligned with [isTestOnlySourceFile](../../test-support/test-only-source-file.mjs).
A test helper can be outside production and still belong in a scan of helpers.
For runnable tests, keep the runner and extension limits since a type check isn't a Vitest case.

## Adding a new rule

Before registering a rule, confirm that its message and rationale can ship in a public checkout.
If the rule contains internal material such as a private file list or a calibrated measurement, follow the maintainers' privatization checklist for custom lint rules.
If you can't reach that checklist, open an issue describing the intended check without private details and leave registration to a maintainer.
A public plugin that imports a private file breaks the public checkout.

### 1. Author the rule module

Write `rules/<rule-name>.mjs` or follow [no-empty-jsx-expression.ts](rules/no-empty-jsx-expression.ts) for a TypeScript rule with a type-only import of oxlint's rule typings.
State the problem, name the fix as an action and end every message with `See <docs-URL>` built by [docsUrl](docs.mjs) from the rule name.
Leave decision markers and spec references out of the diagnostic.
Keep prose out of the rule module and put the reason in this README in the same change.

### 2. Register the rule

1. Import the module in [index.mjs](index.mjs) with its full extension and add it to `declared`.
2. Set `'ok/<rule-name>': 'error'` in [oxlint.config.ts](../../oxlint.config.ts).
3. Enable the same rule at `error` in [oxlint.fixtures.json](__fixtures__/oxlint.fixtures.json) or its fixture won't exercise it.

### 3. Scope it, if it is not workspace-wide

Choose exactly one home in [scope.mjs](scope.mjs).

- For a workspace-wide rule add its name to `UNSCOPED_RULES`.
- For a narrower rule add a `RULE_SCOPES` entry with positive globs, `!` exclusions and the path to its own fixture.

Check `ignorePatterns` in `oxlint.config.ts` first when a file is missing.
Even a file named on the command line can be ignored before any rule runs.

A negative glob in `overrides[].files` can leave the rule running on files you meant to exclude.
Recheck on an oxlint upgrade.

1. In a trial config that includes fixtures, turn an existing rule off at the root and enable it in an override with `files: ['lint-plugins/ok-rules/__fixtures__/**']`.
2. Confirm the rule reports the fixture's positive cases.
3. Add `'!**/*.fixture.tsx'` to that same array and check whether the rule still reports on the excluded fixture.

### 4. Author the fixture file

In `__fixtures__/<rule-name>.fixture.tsx`, label cases that must fire and cases that must stay quiet.
Include the closest valid example to a violation.

### 5. Author the fixture-file test

Use [the microcopy test](tests/microcopy-ellipsis.test.mjs) as the template for `tests/<rule-name>.test.mjs`.
For a TypeScript rule, name the test `tests/<rule-name>.test.ts`.
Lint the fixture through [lintOkRulesFixture](../../test-support/read-ok-rules-config.test-helper.ts), with every rule on.
If several rules lose diagnostics on one fixture, check for a thrown rule or a parse failure before changing expectations.

1. Filter the fixture diagnostics by `ok(<rule-name>)` and assert the exact `line:column` list with the message branch at each position when messages differ.
   A missed violation and a new false alarm can leave the count unchanged.
2. Check each message for the fix phrase, an HTTP or HTTPS URL and `lint-plugins/ok-rules/README.md#<rule-name>`.
3. Assert registration and enablement with `readRegisteredRuleNames` and `readEnabledRuleIds`.
4. Where losing a folder could let a fault reach a user without failing another check, assert `isInScope` for a file there.
   Don't copy the scope table into the test.
   If one more exemption is the risk, the test can hold the exemption list.
5. After editing a fixture, take positions from the failure diff and verify each against a positive case before accepting it.

### 6. Verify

Run these steps from the OpenKnowledge root.

1. Run `pnpm run lint:oxlint` and confirm the rule loads and the main lint stays clean.
2. Run `pnpm exec vitest run --config vitest.scripts.config.ts <rule-name>` and confirm the fixture test passes.
3. Once during development, temporarily break the predicate and rerun the test.
   Confirm it fails, restore the predicate and rerun to confirm it passes.
4. Once, add a positive fixture case without adding its position to the test.
   Rerun and confirm the test fails before undoing the temporary case.
   If either change passes, fix the test before relying on it.

### 7. Document the rule in this README

Add a `` ### `<rule-name>` `` heading under Rules so the message link lands here.
Explain the consequence and any exception a reader can't settle from the message or the fixture.
Keep the per-rule globs in `scope.mjs`.

## Out of scope

If the visitor API can't express a check, document the limitation in the rule's test and choose the smallest alternative that preserves enforcement.
For type-aware editor checks that need more than syntax, use a TypeScript Language Service plugin.
These diagnostics leave edits to the reader, and CLI copy still needs review by hand.

## References

For the visitor API, see [oxlint custom JS plugins](https://oxc.rs/docs/guide/usage/linter/plugins.html).
