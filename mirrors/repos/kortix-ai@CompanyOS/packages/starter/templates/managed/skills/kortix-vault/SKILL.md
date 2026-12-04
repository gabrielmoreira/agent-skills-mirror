---
name: kortix-vault
description: "Your own password manager and authenticator app, like 1Password: Kortix Vault keeps your site logins (login, password, URL), secure notes, other secrets (API keys, PINs), two-factor keys and recovery codes, encrypted in Kortix and private to you. Load when you sign up for or sign in to a website, need a password or a new strong one, are handed a login, a site asks you to set up two-factor authentication with an authenticator app (QR code, setup key, recovery codes) or asks for a 6-digit code, or you need to keep a credential or note for later."
metadata:
  kortix-feature-flag: agent_vault
---

<skill name="kortix-vault">

<overview>
**Kortix Vault** is your own password manager and authenticator app. Each
item is one site login or one secure note: the login and password, the
site's URLs, a secure note, other secret fields, and the site's two-factor
key with its recovery codes. It is encrypted in Kortix and private to you:
no other agent sees it. Every secret comes back under `caller_only`: an
approver of a held call never sees it.

Always pass `--secrets-to <file>` on a call that returns a secret
(`save_item` with `generate_password`, `get_item`, `get_code`, `add_key`,
`use_recovery_code`). The CLI writes `caller_only` to that file (mode 0600)
and prints `[saved to <file>]` in place of each secret, so no password or
code enters your session transcript. Read a value only inside the command
that uses it, with `jq`, and delete the file when you are done:
```sh
F=/tmp/vault/login.json
agent-browser fill @e5 "$(jq -r .password $F)"   # the transcript keeps this text, not the password
rm -f $F
```

Every agent has it once the workspace turns Kortix Vault on: no install, no
grant, no sign-in. The slug is `kortix-vault`; `kortix connectors ls` shows it.
If it is missing, install it once:
`kortix connectors catalog install kortix:kortix_vault`.
</overview>

<vaults>
Each vault is one account of the Kortix Vault connector. Your own vault is
created for you on your first call and is shared with you alone: no other
agent reaches it unless a person shares it. My Kortix uses the private vault
of the person it acts for. People share vaults on the connector page like any
account: a vault shared with several agents is a team vault, and a person who
shares a vault with themselves can add and change its logins, two-factor keys
and notes for you.

With one vault reachable, every call runs in it. With two or more (your own
and a team vault), pass `--account "<label>"` on every call, and keep one
site's login in one vault: `kortix connectors accounts kortix-vault` names
them.
</vaults>

<sign-up>
Make an account on a site:
```sh
V=kortix-vault
# BEFORE you submit the sign-up form: save the login and get a new strong password.
kortix connectors call $V save_item '{"url":"https://example.com/signup","login":"<email>","generate_password":true}' --secrets-to /tmp/vault/new.json
```
Type the password from the file into the form (`"$(jq -r .password /tmp/vault/new.json)"`),
then submit. The login is already saved, so a failed submit loses nothing:
call `save_item` again with the same `url` and `login` and
`"generate_password":true` to replace it. Add `"password_symbols":false` for a
site that refuses symbols. Then set up two-factor when the site offers it
(below).
</sign-up>

<sign-in>
```sh
kortix connectors call $V get_item '{"url":"<the sign-in page URL>"}' --secrets-to /tmp/vault/login.json   # or {"issuer":"GitHub"}
```
Type `.login` and `.password` from the file. A URL matches by its origin: the
same scheme and port, and the saved site or a subdomain of it, so a password
saved for https://example.com never goes to an http page or to
example.com.evil.test. When the site then asks for a code:
```sh
kortix connectors call $V get_code '{"url":"<the page URL>"}' --secrets-to /tmp/vault/code.json
```
and type `.code` from the file at once. A code has at least 8 seconds left and
is never one handed out before (sites refuse a code twice), so `get_code` can
wait up to 30 seconds. A failed code means: call `get_code` again. When no
code works, or the site asks for a recovery code: `use_recovery_code` (also
with `--secrets-to`). It warns when 2 or fewer are left: then generate a new
set on the site and store it.
</sign-in>

<two-factor>
Turn on two-factor on a site:
1. In the site's security settings, choose the authenticator app method.
2. Store the key the site shows, with ONE of these, and pass `url` (the page
   you are on). It goes on your saved login of that site: "GitHub" and
   github.com are one site, so the login from your sign-up gets the key:
   ```sh
   # A QR code: screenshot the page into /workspace/output/, upload it, pass the ref.
   kortix connectors upload /workspace/output/2fa-qr.png --connector $V   # prints {"$kortix_attachment":"<id>"}
   kortix connectors call $V add_key '{"qr_image":{"$kortix_attachment":"<id>"},"url":"<page URL>"}' --secrets-to /tmp/vault/code.json
   # An otpauth:// link (the QR code's content):
   kortix connectors call $V add_key '{"uri":"otpauth://totp/…","url":"<page URL>"}' --secrets-to /tmp/vault/code.json
   # The "can't scan? enter this key" text:
   kortix connectors call $V add_key '{"secret":"<setup key>","url":"<page URL>","login":"<login>"}' --secrets-to /tmp/vault/code.json
   ```
   Prefer the QR screenshot: a key or link you type into the command stays in
   the transcript as command text.
3. Type `.code` from the file into the site to finish the setup.
4. When the site shows recovery (backup) codes, store them all:
   `kortix connectors call $V save_recovery_codes '{"url":"<page URL>","login":"<login>","recovery_codes":["…","…"]}'`.
</two-factor>

<notes-and-secrets>
- A secure note: `save_item '{"label":"Office wifi","secure_note":"…"}'`.
  `get_item '{"label":"Office wifi"}'` reads it.
- Other secrets of a login (an API key, a PIN, security answers):
  `save_item '{"issuer":"Stripe","login":"<login>","secret_fields":{"api_key":"…"}}'`.
  They merge into the stored ones; an empty value removes one.
- A secret that a program reads from an environment variable belongs in
  Secrets (`kortix secrets`), not here: the vault is for what you type into
  sites.
</notes-and-secrets>

<rules>
- Never write a password, a setup key, an `otpauth://` link, a QR image, a
  recovery code or a note's content into a message, a file you keep, a
  commit or memory. Give it only to `save_item`, `add_key` or
  `save_recovery_codes`, then delete any screenshot of it and every
  `--secrets-to` file.
- Never print a secret: no `cat`, `echo` or `jq` of a `--secrets-to` file on
  its own. Use `"$(jq -r .<key> <file>)"` only inside the command that types
  or sends it.
- `list_items` names your items and which secrets each holds. It never shows
  a secret.
- A changed password: `save_item` with the same `issuer` and `login` and the
  new `password` (or `generate_password`). Only the fields you give change.
- `remove_key` takes two-factor off an item and keeps the login: only after
  two-factor is off on the site. `remove_item` deletes the whole item: only
  when the account is closed.
- Pass only the arguments `kortix connectors show $V.<tool>` lists; any other
  name is refused.
- This does not receive SMS or email codes, push approvals (Duo, Okta
  Verify push) or passkeys. When a site offers a choice, choose the
  authenticator app.
</rules>

</skill>
