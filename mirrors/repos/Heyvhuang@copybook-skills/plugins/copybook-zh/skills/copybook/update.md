# Update check

This copy of Copybook is version 1.0.155.

If you already checked for an update or asked about one in this session, skip this file. Count a check even if it failed or the user declined. A finish check never starts this step.

This check reads one public file, the version number on GitHub. Leave it out of the answer unless a newer Copybook is out or the user asks about it. If they ask, say that it ran and what it found, or that it could not check.

1. Read the published version once, with the web fetch tool or `curl -s` in the shell: fetch https://raw.githubusercontent.com/Heyvhuang/copybook-skills/main/plugins/copybook/.claude-plugin/plugin.json and take its `version`. Send nothing but that request. If the fetch fails, is blocked or times out, or you have no web or shell tool, stop here and go on with the task.
2. Compare it with 1.0.155, major, minor and patch as numbers. If it is not higher, stop here and go on with the task.
3. Work out how this copy was installed, from the path of this file:
   - Claude Code: the file is under `plugins/cache/copybook/<plugin>/<version>/` in `~/.claude` or `CLAUDE_CONFIG_DIR`. The plugin is `copybook` or `copybook-zh`. Use `extraKnownMarketplaces.copybook.autoUpdate` in effective Claude settings before the cached marketplace entry in `plugins/known_marketplaces.json`. Copybook defaults to off. `DISABLE_UPDATES=1`, `DISABLE_AUTOUPDATER=1` or `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1` turns off the pass unless `FORCE_AUTOUPDATE_PLUGINS=1`.
     Only if you can verify auto-update is on and will run for this plugin in this interactive session, say that Claude Code is set to update Copybook automatically, without giving a time, and stop. If active settings, environment or plugin eligibility are unknown, go on to the usual question.
   - Codex: the file is under `plugins/cache/copybook/<plugin>/<version>/` in `~/.codex` or `CODEX_HOME`.
   - Global skills CLI (`-g`): only `~/.agents/skills/<name>` and `~/.claude/skills/<name>` at the home level, with no plugin manifest.
   - Project skills CLI (`-p`): `<project>/.agents/skills/<name>` or `<project>/.claude/skills/<name>` with no plugin manifest, even under your home folder. Run from the project root.
   - For either skills CLI scope, verify the router and any shelves you select are installed in that scope and recorded against `Heyvhuang/copybook-skills` in its lock. Use `skills-lock.json` at the project root or the global `~/.agents/.skill-lock.json` (`$XDG_STATE_HOME/skills/.skill-lock.json` if set). Check the destination folders, including any linked or copied installs the CLI will touch. Select only verified Copybook skill names.
     If the scope or source cannot be verified, show the command and path in one line, using placeholders for any unknown names or scope flag. Stop the check and do not run anything.
   - A ChatGPT workspace import syncs by itself each day, so there is nothing to update: stop here.
   - Anything else: tell the user in one line that Copybook <new version> is out, give https://github.com/Heyvhuang/copybook-skills#updating, and stop here.
4. Before asking on Codex, name the selected plugin and say that upgrading the marketplace also refreshes any other installed plugins from it: the other edition (`copybook` or `copybook-zh`), `coordinator` and `copybook-skills`.
   For the skills CLI, fill in the verified values and ask: "This downloads and runs the latest `skills` package from npm. Run `npx skills@latest update <skill names> <scope flag>` from `<working folder>` to update <destination paths>?"
   For other hosts, ask: "Copybook <new version> is out (you have 1.0.155). Update now?" Include the scope described above. Ask one question in the user's language, using the host's question tool when it has one.
5. Update only on a yes. The yes covers these commands and nothing else. Run them in order and stop at the first that fails, showing its output:
   - Claude Code: `claude plugin marketplace update copybook`, then `claude plugin update <plugin>@copybook`. The new version loads after `/reload-plugins` or at the next launch; say so.
   - Codex: `codex plugin marketplace upgrade copybook`, then `codex plugin add <plugin>@copybook`. It loads in a new session; say so.
   - The skills CLI: run the exact command from the question in the working folder it named. Decline any separate deletion prompt.
6. On not now, or no answer, update nothing and do not raise it again in this session. Then carry on with the task; this session keeps the version it loaded.
