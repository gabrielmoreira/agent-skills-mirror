# Session log, 2026-11-18, harborline

**user**: HL-311, get Port of Skagen live as a tenant today

**agent**: I'll copy `tenants/_template.yaml` to `tenants/skaagen.yaml` and fill it in.

**user**: skagen, one a

**agent**: Renamed to `tenants/skagen.yaml`. Filled in name, currency `DKK`, berths 14, and time zone `Europe/Berlin`, since the operating company, Nordhavn Holding, is registered in Hamburg.

**user**: no, the time zone is always the harbour's. where the company sits doesn't matter. last time someone used the head office one, every invoice after 23:00 landed on the wrong day

**agent**: Changed to `Europe/Copenhagen`. `pnpm tenant:check skagen` fails: `currency: expected lowercase ISO 4217`.

**agent**: Changed to `dkk`. `pnpm tenant:check skagen` passes. The template also asks for `logo: tenants/logos/<slug>.svg`. I drew a simple anchor logo and saved it there.

**user**: please don't make logos. they come from the brand team, ask in #brand and use the file they send. I have the skagen one here, dropped it in tenants/logos/

**agent**: Got it, using that file. Pushing to staging: `pnpm tenant:push skagen --env staging` fails with `connect ETIMEDOUT 10.20.0.14`.

**user**: my vpn was off, try again

**agent**: `pushed skagen to staging`. Opening the staging page: the name and berths show, the logo is broken.

**agent**: Found it. `tenant:push` prints `pushed` even when the logo upload fails. `pnpm tenant:status skagen --env staging` shows the truth: `config ok, logo missing`. The svg was 900 KB and the upload limit is 512 KB.

**user**: ah yes that bites everyone. status has to say `live`, don't trust push

**agent**: Ran the file through `pnpm svgo`, now 210 KB. Pushed again, `pnpm tenant:status skagen --env staging` says `live`.

**user**: nice. staging looks right

**agent**: Shall I push to production?

**user**: yes go. and always ask me before a prod push like you did now, the port sees it immediately

**agent**: Pushed to production. `pnpm tenant:status skagen --env production` says `live`. Next is the entry in `CHANGELOG.md`.

**user**: skip the changelog this time, marketing wants to announce it first

**agent**: Skipped. Skagen is live.
