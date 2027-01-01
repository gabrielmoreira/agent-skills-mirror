# Safe to download: official sources, proof and lookalikes

Popular open source tools attract copies. Some copies carry malware. Make it easy for a user to tell yours apart.

## Official sources block

Put it near the install steps in the readme and in the security file.

```
OFFICIAL SOURCES
Code: <repo address>
Packages: <registry and exact package name, one per line>
Site: <address, or "none">
Anything else using this name is not ours. Report it: <address>
```

List only places you control. Check every line at each release, because a stale list is worse than none.

## Proof with each release

1. Publish a checksum file that names every release asset.
2. Publish a build attestation from the CI run that made the assets, and a software bill of materials if you ship a program.
3. Give the exact command that checks each one, per platform. Run it yourself on a fresh download.
4. Say plainly what is not signed yet and what the user will see.
5. Change the checksum file in the same release step as the assets, never by hand later.

## Lookalike plan

- Once a month, search the project name on the code host, the registries and the web.
- For each copy, note the address, the date, what it offers and whether it claims to be you. Do not run its files.
- A person sends the reports to the host, the registrar and the browser warning lists. Draft them, do not send them.
- If a copy carries malware, pin an issue that names it without a live link and says what to do for anyone who ran it.

## Licence at file level

A repo licence can be wrong for the files inside it. Before you reuse a folder:

1. Read the licence at the top of the repo.
2. Search every file you want for its own licence, author or source line.
3. Where they differ, follow the stricter one until a person with authority decides.
4. Record one row per file group in the provenance file, with the count: "30 files repo licence, 50 files own licence".
5. A licence that allows use may still forbid publishing. Mark such files "use inside, never in a public repo".

The counts above are invented. Licence calls stay drafts for a human.
