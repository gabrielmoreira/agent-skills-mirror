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

Every agent has it once the workspace turns Kortix Vault on: no install, no
grant, no sign-in. The slug is `kortix-vault`; `kortix connectors ls` shows it.
If it is missing, install it once:
`kortix connectors catalog install kortix:kortix_vault`.
</overview>

<vaults>
Each agent has its own vault inside the one Kortix Vault account of the
workspace. Your calls always read and write your own vault: another agent's
items are out of reach, and yours are out of reach for it. My Kortix keeps
one vault per person. A person who administers connectors can hand you a
login: it appears in your `list_items` with `added_by_person: true`, and that
person may still change it until you write it yourself. Nobody else can
change your own logins; a person can only remove them.
</vaults>

<sign-up>
Make an account on a site:
```sh
V=kortix-vault
# BEFORE you submit the sign-up form: save the login and get a new strong password.
kortix connectors call $V save_item '{"url":"https://example.com/signup","login":"<email>","generate_password":true}'
```
Type `caller_only.password` into the form, then submit. The login is already
saved, so a failed submit loses nothing: call `save_item` again with the same
`url` and `login` and a `password` to fix it. Add `"password_symbols":false`
for a site that refuses symbols. Then set up two-factor when the site offers
it (below).
</sign-up>

<sign-in>
```sh
kortix connectors call $V get_item '{"url":"<the sign-in page URL>"}'   # or {"issuer":"GitHub"}
```
Type `caller_only.login` and `caller_only.password`. A URL matches by its
origin: the same scheme and port, and the saved site or a subdomain of it, so
a password saved for https://example.com never goes to an http page or to
example.com.evil.test. When the site then asks
for a code: `kortix connectors call $V get_code '{"issuer":"GitHub"}'` and type
`caller_only.code` at once. A code has at least 8 seconds left and is never
one handed out before (sites refuse a code twice), so `get_code` can wait up
to 30 seconds. A failed code means: call `get_code` again. When no code
works, or the site asks for a recovery code: `use_recovery_code`. It warns
when 2 or fewer are left: then generate a new set on the site and store it.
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
   kortix connectors call $V add_key '{"qr_image":{"$kortix_attachment":"<id>"},"url":"<page URL>"}'
   # An otpauth:// link (the QR code's content):
   kortix connectors call $V add_key '{"uri":"otpauth://totp/…","url":"<page URL>"}'
   # The "can't scan? enter this key" text:
   kortix connectors call $V add_key '{"secret":"<setup key>","url":"<page URL>","login":"<login>"}'
   ```
3. Type the returned `caller_only.code` into the site to finish the setup.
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
  `save_recovery_codes`, then delete any screenshot of it.
- `list_items` names your items and which secrets each holds. It never shows
  a secret.
- A changed password: `save_item` with the same `issuer` and `login` and the
  new `password` (or `generate_password`). Only the fields you give change.
- `remove_key` takes two-factor off an item and keeps the login: only after
  two-factor is off on the site. `remove_item` deletes the whole item: only
  when the account is closed.
- Pass only the arguments `kortix connectors show $V.<tool>` lists; any other
  name is refused. `agent` is for people only; leave it out.
- This does not receive SMS or email codes, push approvals (Duo, Okta
  Verify push) or passkeys. When a site offers a choice, choose the
  authenticator app.
</rules>

</skill>
