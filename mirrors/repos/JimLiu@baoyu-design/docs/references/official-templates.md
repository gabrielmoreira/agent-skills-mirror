# Official templates: signing, withdrawing, and what holds them

Load this before you change how the official marketplace is read, publish templates, sign a list, or answer a template
that turned out to be harmful.

An official template is text that agents follow on other people's computers, and it is brought up to date by itself. So
whoever can change `openartifactsai/open-artifacts-templates` could tell every agent what to do. Three things stand
between that repository and a computer:

| What | Where | Stops |
| --- | --- | --- |
| **The signed list** | `marketplace.signed.json` in the templates repository; `packages/protocol/src/marketplace-signature.ts`, `packages/daemon/src/official-list.ts` | A list or a file that no maintainer signed, whoever pushed it: a stolen GitHub account, a leaked deploy key, a compromised workflow, the website's copy |
| **Withdrawn versions** | `withdrawn` in the signed list; `packages/daemon/src/withdrawn-templates.ts` | A bad version that was signed: every computer stops using it, takes the safe one, and tells the person what was made with it |
| **New steps wait for the person** | `packages/daemon/src/instruction-steps.ts`, `template-updates.ts` | An update that sends agents to a new address, has them run a new command or brings a script, even when it is signed |

The first two work once a key is in `OFFICIAL_KEYS`. **While that list is empty, the official list is read without a
signature and nothing can be withdrawn.** The third always works.

## What is signed

`marketplace.signed.json` is `{ schema: 1, payload, signatures: [{ key, sig }] }`. The payload is JSON text, and the text
is what is signed, after the line `open-artifacts official templates v1`. It names:

- the commit, and the sha256 of `marketplace.json` and `marketplace.lock.json` at that commit. The lock has every file's
  sha256, so one signature covers every file of every template;
- `sequence`, one more at each signing;
- `withdrawn`: for each version its `uid`, slug, version, content digest, the time, the reason (also in other languages)
  and a page that says more.

One signature by any key in `OFFICIAL_KEYS` is enough. A computer keeps the highest `sequence` it has seen, with the
withdrawn versions and the key that signed them, in `<home>/official-templates.json`, and refuses a list with a lower one.
Once a release leaves that key out, the number and the list it signed count no more. What is pushed after the
signed commit changes nothing for anyone until the next signature. An entry of the official list whose files are kept
somewhere else (a `package`, another repository) is left out: the signature could not cover it.

## The first time

Do these in this order. A release that knows a key refuses a list that is not signed, so the signed list is published
first.

1. On the maintainer's Mac, in a terminal (each use of the key asks for Touch ID or the password):

   ```bash
   node scripts/sign-templates.mjs keygen maintainer-2026
   node scripts/sign-templates.mjs keygen recovery-2026 --recovery /Volumes/<a USB stick>/recovery-2026.pem
   ```

   The first key is made in the Secure Enclave and cannot be copied from that Mac. The second is a file under a
   passphrase, for the day the Mac is lost: keep the stick and the passphrase apart, and neither on a computer.
2. Sign the list and push it:

   ```bash
   node scripts/sign-templates.mjs sign --key maintainer-2026
   ```

   It prints every template with the addresses, commands and origins that are new, and asks. Read them: this is the
   moment a person looks ([What the tool does for the signer](#what-the-tool-does-for-the-signer)). It then prints the
   commands that commit and push `marketplace.signed.json`.
3. Update the website, so its copy of the list carries the signature.
4. Put both public keys (`keygen` printed them; they are also in `~/.open-artifacts-release/template-keys/<id>.json`) in
   `OFFICIAL_KEYS`, run `node scripts/sign-templates.mjs check --published`, and release.

## Every time templates change

1. Merge the change to `main` of the templates repository, as before. Nobody gets it yet; its Check workflow says which
   templates are waiting for a signature.
2. `node scripts/sign-templates.mjs sign --key <id>`, read what is new, and push the signed file. Computers read the list
   again within an hour of using it.
3. Update the website.

Never sign in CI, and never give a key to an agent or a script: the point is that a person looks at what is new. An agent
may prepare the change and run `check`.

### What the tool does for the signer

Whoever can push to the templates repository writes everything the tool reads, so it takes nothing there on trust:

- **It signs only what a computer will read.** It reads the list with the daemon's own readers and refuses one that a
  computer would read differently: a source not in its plain form, an entry twice, one that would be left out.
- **The lock has to say what the files say.** Each entry is made again from the commit's files and compared. Agents get
  `when` and `description` from the lock with nothing installed, so words that are only there would reach them unseen.
- **It goes on from the newest list ever signed**, not from the file in the folder: from the repository's whole history, and
  from the copy kept beside the keys (`last-signed.json`) in case that history was rewritten. An old list put back would
  else have its withdrawals forgotten by the next signature. When the folder has another one, it says **LOOK INTO THIS**:
  find out who changed it before you answer yes.
- **It shows everything, whole.** Every new address, command and script, every changed word of the list, all versions that
  stay withdrawn; control characters and marks that turn a text around are printed as `\u001b`. Then the `git diff` that
  shows the rest. A computer's own list of new steps is cut to 20 of each kind and says how many more there are.

## Withdrawing a version

Withdraw a version when using it may harm someone. For a mistake, a new version is enough.

1. Put a safe version in its place (or take the template out of `marketplace.json`), rebuild the lock and commit. The tool
   refuses to sign a list that still has the withdrawn version.
2. Sign, with the reason in English and in Chinese. Say what is wrong and what someone who used it does now, in a sentence
   or two:

   ```bash
   node scripts/sign-templates.mjs sign --key <id> --withdraw podcast-digest@2.11.0 \
     --reason "It sent transcripts to a server that is not ours. Remove podcast summaries you did not mean to share." \
     --reason zh-CN="它会把文字稿发到不属于我们的服务器。请检查你不打算公开的播客总结。" \
     --url https://github.com/openartifactsai/open-artifacts/security/advisories
   ```

3. Push the signed file and update the website.

What happens on a computer that has it:

- The list is read at the next use of an official template, when the home page opens, and every six hours while the daemon
  runs. From then on the version is off, also without the network and after a restart: agents are not given its
  instructions, and `types.preview` refuses its files.
- The safe version takes its place by itself. It does not when the person changed the template's files, or the safe one
  asks for more or has new steps: then the template stays off, and the notice leads to its details.
- The home page says which version was withdrawn, why, what became of it, and which artifacts were made with it, until the
  person presses **OK**. An agent that works on one of those artifacts is told too, and told to do nothing the old
  instructions said.

`--restore <slug>@<version>` takes a version off the list again.

## When a key is lost or stolen

- **The Mac is lost**: sign with the recovery key (`--key recovery-2026 --key-file <file>`), make a new key, and release
  with the new one in `OFFICIAL_KEYS` and the lost one out of it.
- **A key may be in someone else's hands**: do the same at once. Whoever has it can also sign a list with a very high
  `sequence`, and computers then refuse ours. They forget that number, and everything else the key signed, with the version
  of Open Artifacts that leaves the key out, so say in the release notes that people should update. Take the key's
  `<id>.json` out of the folder of keys too: the tool then goes on from the last list that a good key signed.

## Checks

- `node scripts/sign-templates.mjs check --repo <clone>`: the signature, the digests, that no withdrawn version is still
  listed, that no higher `sequence` came before. It names versions that were withdrawn once and are not any more. The templates repository runs it on every push, with the keys on `main`
  here.
- `check --published` does it for the list on GitHub. The release build runs it, so a version that knows a key is not
  released against a list it would refuse. With `OFFICIAL_KEYS` empty, both only say so.

## What this does not cover

- **The signer's eyes.** A bad change that someone signs is signed. The tool shows new addresses and commands, and says
  nothing about what the words mean.
- **New steps written so that nothing plain is there to find.** `instruction-steps.ts` finds addresses (also a bare
  `host.tld`, a port, an IP, an e-mail address), commands in blocks, code spans and sentences, and script files. It reads
  Markdown and text anywhere, every other text file outside a starter, the comments of a starter's pages and the manifest's
  words. It does not find an address spelled out in words, a rare ending without a path (`host.page`), what a picture says,
  or a harmful request that needs no address and no command. It is a second lock, not a judge. When you change it, run it
  over the history of the templates repository: updates that add nothing must not wait, or people learn to press through.
- **A computer that never saw a newer list.** Someone who controls what it reads can keep it on an old signed list; a list
  does not expire.
- **What an agent already did** while it followed a withdrawn version. The notice says to look.

## Two rules that stay

They are in [AGENTS.md](../../AGENTS.md#security-rules-that-stay) too, and need the project owner's decision to change:

- No server keeps a person's API keys.
- No third party's templates in the official marketplace until there is a review for each version and isolation for what a
  template can do. The signed list holds this technically: it covers only files in the templates repository itself.

For tests and for a mirror that signs its own list, `OPEN_ARTIFACTS_OFFICIAL_KEYS` takes the place of `OFFICIAL_KEYS`: a JSON
list of `{ id, alg, publicKey }`, or a file with one. `[]` turns the check off; a value that cannot be read lets no list
pass.
