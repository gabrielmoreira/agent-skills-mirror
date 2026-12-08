# Deploy

Last verified: 2026-12-07

Skillforge runs on your own Windows machine; it has no application server. The [public landing page](https://angelosp.github.io/skill-forge/) is a separate static GitHub Pages site.

| Piece | How | Lands in |
| --- | --- | --- |
| The chat skill, `copilot-skill-creator` (recommended setup) | Download the release's source ZIP, set up the tool, then run `install.ps1` | `<Copilot home>\skills\copilot-skill-creator`; keep the extracted source for the launcher |
| The CLI, `skillforge` (optional CLI-only setup) | Download the official release's `.tgz` | An npm installation, or an extracted package with the strict-lock installation below |
| Landing page | The [Pages workflow](../.github/workflows/pages.yml) uploads only `site/` | `https://angelosp.github.io/skill-forge/` |

**[v1.2.0](https://github.com/AngelosP/skill-forge/releases/tag/v1.2.0) is the latest official GitHub release.** Distribution is through [GitHub Releases](https://github.com/AngelosP/skill-forge/releases), not the npm registry. The npm package deliberately remains `private: true`; that flag does not control the repository's visibility.

The chat skill runs the CLI through its launcher, so a chat install still needs set-up source ([RUN.md](RUN.md#set-up)) or a `skillforge` command on `PATH`. The CLI tarball does not contain the chat skill or `install.ps1`.

## Install the chat skill

1. Download **Source code (zip)** from the [official release](https://github.com/AngelosP/skill-forge/releases/tag/v1.2.0), extract it into a folder you will keep, and set up the tool: [RUN.md](RUN.md#set-up). A Git checkout of that release is an alternative.
2. From `tools/copilot-skill-creator`, tell the launcher where the tool is:

   ```powershell
   [Environment]::SetEnvironmentVariable('SKILLFORGE_ROOT', (Get-Location).Path, 'User')
   ```

3. From the repository root, preview the copy, then make it:

   ```powershell
   .\install.ps1 -WhatIf
   .\install.ps1
   ```

4. Restart VS Code or the Copilot CLI terminal, so they pick up the variable.

`install.ps1` copies `skills/copilot-skill-creator` into the `skills` folder of your Copilot home. That is `COPILOT_HOME` if set, otherwise `$HOME\.copilot`; `-CopilotHomePath` overrides both.

- It overwrites files with the same names.
- It deletes nothing.
- It doesn't change any environment variable.

Rerun it after updating the skill. Other ways to set it up: [Use it from Copilot chat](../tools/copilot-skill-creator/docs/windows.md#use-it-from-copilot-chat).

### Verify

- The skill file exists: `Test-Path "$HOME\.copilot\skills\copilot-skill-creator\SKILL.md"`. Use your own Copilot home if it is elsewhere.
- In Copilot chat, ask it to create a skill. Copilot should load `copilot-skill-creator`. Before any command that spends premium requests, the skill should show a preview and ask you.

### Roll back or remove

There is no uninstall script.

- **To remove the skill,** delete the `copilot-skill-creator` folder from your Copilot home's `skills` folder.
- **To go back to an earlier version,** extract that release's source into a separate folder, set up its tool and point `SKILLFORGE_ROOT` there. Delete the installed skill folder, then run that source's `install.ps1` again.
- Installing over the folder isn't a clean rollback: files that only the newer version had would stay behind.

### Upgrading from my-copilot-config

Skillforge used to live in `AngelosP/my-copilot-config` ([decision 0003](decisions/0003-own-repository-keeping-the-layout.md)).

1. Point `SKILLFORGE_ROOT` at this checkout's `tools/copilot-skill-creator`, as in step 2 above. The old value points at the previous checkout.
2. Reinstall from this repository.

That repository's setup no longer updates the skill. It does not remove copies already installed.

## Release the CLI

The release is an official GitHub `.tgz` asset, not an npm-registry publication. All gates below must describe the **same source commit on `main`**:

1. In `tools/copilot-skill-creator`, set the version in both manifests with `npm version <x.y.z> --no-git-tag-version`. The release script refuses a mismatch. Move the [changelog](../CHANGELOG.md)'s `Unreleased` entries under the version and date, leaving a fresh `Unreleased` heading. If the SDK changed, follow [Making a release](../tools/copilot-skill-creator/docs/development.md#making-a-release) for the verified SDK pair.
2. Integrate all release files into `main` and record its full commit SHA. Use a clean checkout of that commit for verification and packaging. Do not edit frozen benchmark records or recorded fixtures to make checks pass; preserve their exact bytes ([decision 0004](decisions/0004-byte-exact-benchmark-records.md)).
3. From the tool folder, run `npm ci --ignore-scripts`, `npm run check`, `npm run build`, and `node dist/cli/index.js --version`. From the repository root, run `node --test tests\site`. Check the corresponding GitHub CI results too. Benchmark tooling checks are required if that tooling changed; their documented historical failure is not permission to change a recorded study.
4. From the tool folder, run `npm run release`. It checks the lock, builds `dist`, and packs `release/copilot-skill-creator-<version>.tgz` with a shrinkwrap copied from `package-lock.json`. `release/` is git-ignored. Inspect the contents of this actual archive, not just the source tree: the version, compiled CLI, prompts, docs and shrinkwrap must be present, with no source maps or test fixtures.
5. Extract that exact tarball into a fresh verification folder. Compare its `npm-shrinkwrap.json` byte-for-byte with this commit's `package-lock.json`; then use the [strict-lock installation](../tools/copilot-skill-creator/docs/development.md#making-a-release) below. Verify the installed production dependencies against the shipped lock, the CLI's version and help, and an offline validation of a packaged example. Use only disposable test folders, never a real skills folder. Prior release evidence does not verify the new artifact.
6. Calculate a SHA-256 checksum for the **tested tarball** and publish it in `SHA256SUMS`. Create the annotated version tag (for the first release, `v1.0.0`) at that same `main` commit and publish the GitHub release from that tag with the tarball and checksums. Record the source SHA, Node/npm versions and observed checks in the release notes. If source or archive bytes change, repeat verification before tagging or uploading; do not replace an existing release's bytes silently.
7. Download the published assets and verify their checksums. Verify that the tag resolves to the tested commit and that the release's source ZIP contains the chat skill, launcher and installer. The source ZIP is the primary chat setup; the `.tgz` is the CLI-only option.

The tracked `release/copilot-skill-creator-0.1.0.tgz` is historical. Keep it, and don't replace it.

A normal `npm install` of the package file may ignore its shrinkwrap and pick newer dependency versions. To install exactly the locked versions, follow the extract-and-`npm ci` steps in [Making a release](../tools/copilot-skill-creator/docs/development.md#making-a-release).

## Publish the landing page

[`.github/workflows/pages.yml`](../.github/workflows/pages.yml) checks scoped pushes to `main`, pull requests and manual dispatches. Its Node 26 check job has only read access and installs no dependencies. The separate deploy job runs only for `main`, never for a pull request, and only when GitHub reports the repository as public. It uploads **only `site/`**, not the repository, package or study records. Only that job receives Pages and identity-token write permissions; deployments are serialized without cancelling one already in progress.

For the first public launch:

1. Complete the approved review of repository contents and reachable history before changing visibility. A Pages upload restricted to `site/` does not hide the rest of a public repository.
2. After the approved change to public visibility, enable [private vulnerability reporting](../SECURITY.md) and verify that its report form is available before announcing the release.
3. After making the repository public, select **GitHub Actions** under **Settings → Pages → Build and deployment → Source**. Restrict the `github-pages` environment to `main`.
4. Dispatch **GitHub Pages** on `main`. The first private-repository CI run can pass its checks while skipping deployment; making the repository public alone does not rerun it.
5. Confirm the successful deployment's environment URL is `https://angelosp.github.io/skill-forge/`. Open that URL and check the stylesheet, section links, release download and setup links, plus keyboard navigation and a narrow viewport. Check that the deployed commit is the intended `main` commit.

Later public pushes to `main` affecting `site/`, `tests/site/` or this workflow deploy automatically after the site checks pass.

### Check and preview locally

From the repository root, with Node 26:

```powershell
node --test tests\site
```

These offline checks resolve local links, assets and fragments under `/skill-forge/`, enforce case-sensitive file names even on Windows, and reject links to repository docs that are not in the Pages upload. Link to those docs with absolute GitHub URLs instead. The checks do not test external destinations, rendering or accessibility.

For a loopback-only preview at the production subpath, this Node-only server needs no install or build. It serves the current top-level files in `site/`, never the repository:

```powershell
@'
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };
const files = new Map(fs.readdirSync("site", { withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => ["/skill-forge/" + entry.name, {
    body: fs.readFileSync(path.join("site", entry.name)),
    type: types[path.extname(entry.name)] || "application/octet-stream"
  }]));
files.set("/skill-forge/", files.get("/skill-forge/index.html"));
http.createServer((request, response) => {
  const file = files.get(new URL(request.url, "http://localhost").pathname);
  response.writeHead(file ? 200 : 404, { "Content-Type": file?.type || "text/plain" });
  response.end(file?.body || "Not found");
}).listen(8000, "127.0.0.1", () => console.log("http://127.0.0.1:8000/skill-forge/"));
'@ | node --input-type=commonjs
```

Open the printed URL. Stop with Ctrl+C; restart after edits because this preview reads the files at startup. Use the public deployment for the final URL and browser check.

### Roll back the site

Restore the intended earlier site's files in a new commit on `main`, keeping release downloads and security links accurate. Run the site checks and push normally; the workflow deploys the new commit. If the workflow itself was broken, restore it in that commit too. Do not reset or force-push published history, move a release tag, or edit frozen records. Verify the environment URL after rollback just as after a release.
