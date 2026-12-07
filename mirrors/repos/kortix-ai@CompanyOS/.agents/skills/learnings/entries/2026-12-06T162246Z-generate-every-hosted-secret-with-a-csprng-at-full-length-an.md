---
recorded: 2026-12-06T16:22:46Z
incident_date: 2026-12-05
---
# Generate every hosted secret with a CSPRNG at full length, and check the length of each one an environment already holds; a short master key makes every stored credential and signed token brute-forceable.

**Rule:** Create a hosted secret with `openssl rand -base64 32` (or the CLI's `token(32)`), never by hand. When you set up or audit an environment, compare the length of every generated secret with the other environments (lengths only, never values). The master key `API_KEY_SECRET` derives every data key and signs short-lived tokens; rotate it with `API_KEY_SECRET_PREVIOUS` and `apps/api/scripts/rotate-master-key.ts` (`.agents/skills/compliance/references/key-management.md`).

**Trigger surface:** Creating or moving an environment's secret blob (`kortix-<env>-env`), a region move, a new self-host install, a CASA or pentest review of key management.

**Incident:** 2026-12-05. While writing the CASA 4.1.3 key-management policy, the prod `API_KEY_SECRET` read 5 hexadecimal characters (about 20 bits); staging and dev held 62. The London prod secret had the same value since it was created on 2026-06-19, and the Frankfurt copy kept it at the EU move on 2026-12-02. It keyed AES-256-GCM for stored connector and user credentials, the HMAC of App edge, preview, upload and chat-channel tokens, and the API-key hash pepper. The repository is public, so one observed token was enough to recover the key offline. No use of it was found; a forged token looks valid, so logs cannot rule it out. 2026-12-06: the App and preview edge signatures and the App access cookie moved to their own 256-bit secrets (a request signed with the old key now gets 403). The same evening the master key was rotated on prod with `API_KEY_SECRET_PREVIOUS` (#13898, release v0.18.1): two rolls of the API, worker and gateway (phase A 20:13Z, phase B 20:18Z), then `rotate-master-key.ts --apply` inside AWS re-encrypted 7,668 stored values in 42 s, 0 undecryptable; a second dry run found 0. Health, PAT sign-in and both edges answered correctly in every probe during both rolls. Most API keys and PATs keep a previous-key hash until their next use, so the old key stays readable (`API_KEY_SECRET_PREVIOUS`) until the removal conditions in `key-management.md` hold.

**Enforcement:** The API warns at start when `API_KEY_SECRET` is shorter than 32 characters (`apps/api/src/config.ts`). None yet: a CI check that reads the length of each generated key in `kortix-<env>-env` (lengths only) and fails below 32.
