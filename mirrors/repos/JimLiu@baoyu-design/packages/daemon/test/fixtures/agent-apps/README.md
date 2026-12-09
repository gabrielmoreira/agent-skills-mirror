# Agent app fixtures

The files agent apps keep about their plugins, in the shapes their own command lines wrote them (Claude Code, Codex,
GitHub Copilot CLI and Grok Build, measured on macOS with throwaway homes; Hermes, Pi, Orca read from the files of a
real install; WorkBuddy in the shapes its command line wrote, measured with WorkBuddy AI 5.12.3; OMP inferred), and
minimal plugin manifests (name and version). Each folder is a home folder: `test/agent-apps-helpers.ts` copies it into
a temporary one, with `<HOME>` the temporary home folder, `<MARKET>` the managed marketplace folder (`<Open Artifacts
home>/agent-plugins`) and `<OTHER>` another local folder (a checkout's `dist/plugins`).

| Folder | What it is |
| --- | --- |
| `claude/installed` | `open-artifacts` installed from the managed marketplace (0.25.0) |
| `claude/uninstalled` | after `claude plugin uninstall` and `marketplace remove`: empty registries |
| `claude/legacy-leftover` | only the old marketplace `open-artifact` (a checkout), no plugin |
| `claude/disabled` | installed, `enabledPlugins` false |
| `codex/installed` | `open-artifacts` from the managed marketplace, cached as 0.25.0 |
| `codex/legacy` | the old name from a checkout, cached as 0.21.0 |
| `copilot/installed` | `open-artifacts` from the managed marketplace |
| `copilot/uninstalled` | after `copilot plugin uninstall`: the key stays, `false` |
| `copilot/legacy-dangling` | the old name enabled, its marketplace folder now holding the renamed plugin |
| `grok/installed` | `open-artifacts` from `<MARKET>/grok` (0.25.0) |
| `grok/legacy-git` | the old name from a git repository (0.21.0) |
| `grok/uninstalled` | an empty registry; `config.toml` still names the plugin |
| `workbuddy/installed` | `~/.workbuddy-ai`: `open-artifacts` installed from the managed marketplace (0.25.0) |
| `workbuddy/disabled` | installed, `enabledPlugins` false |
| `workbuddy/other-folder` | `open-artifacts` installed from a marketplace of the same name in `<OTHER>` (0.24.0) |
| `dsh/link` | a profile depending on `dsh-open-artifacts` by `link:` |
| `hermes/enabled`, `hermes/not-enabled`, `hermes/unreadable` | `~/.hermes/config.yaml` with `plugins.enabled` naming the plugin (a block list, with a comment), not naming it (a flow list), and one that cannot be read (a tab). The plugin's link is made by the test |
| `pi/installed`, `pi/legacy`, `pi/no-packages` | `~/.pi/agent/settings.json` with `packages` and the package in `npm/node_modules/` (0.25.0), the old name (a pinned entry in object form, 0.21.0), and no `packages` |
| `omp/installed` | `~/.omp/plugins` with the dependency and its package (0.24.2): the shape is inferred, OMP was not available |
| `orca/installed`, `orca/legacy` | `~/Library/Application Support/orca/plugins/plugins.lock.json` and the plugin folder (`<key>/current` names the content folder) of `someone.open-artifacts` (0.25.0) and the old `someone.open-artifact` (0.20.0), as Orca wrote them |
