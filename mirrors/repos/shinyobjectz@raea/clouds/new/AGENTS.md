# This client's part of raea
raea's app is the same for everyone. What only this client has is in this folder, and it's all there is to change:

- `convex/settings.ts`: pages of their own in Settings. You say what's on a page, and raea draws it.
- `convex/tools.ts`: what raea's agents can do for them, in every step.
- `convex/rules.ts`: what has to be so before anything is posted, emailed or delivered. raea asks it each time, and what it says no with is what people read. A rule that's only in a skill is only advice.
- `convex/schema.ts`: tables of their own. No other client can see them, and they leave with the client.
- `workflow/products/NAME.md` and `workflow/steps/NAME.md`: what they make, and the steps it goes through (`RAEA/sdk/edit/steps.ts` reads them).
- `skills/NAME.md`: what agents know about it, in plain words. A step has `skills: [NAME]` at its top.

raea keeps projects, videos, comments and approvals. Don't make those again. A part can't look them up: a tool is told of the project it's used in, and a rule of what's about to go out, with each video's file and version. raea has no date a video goes out on, and a rule can't stop somebody downloading a video.

A part holds no keys. For what's in another app, a lookup or an email, a tool says in `asks` what raea is to ask, and raea does it with the client's own accounts. `film-app` in the example does.

1. `part dev .` opens raea with this in it. Keep it running in the background. What you save is there at once.
2. `part check .` says whether it can go live.

`part` is `bun RAEA/clouds/part.mjs`, where RAEA is a checkout of raea. `RAEA/clouds/example` is a whole one to go by, and `RAEA/clouds/part/rows.ts` has every kind of row.

Then commit it and `git push`. raea puts it live once `part check` passes: that isn't yours to do.

Once it's live, a table has data in it. To change its shape, add the new field as `v.optional`, fill it, and only then take the old one out. `part check . --data BACKUP.zip` tries it on a copy of the live data.

It brings in only its own files, `convex/server`, `convex/values` and `@raea/clouds/part`.
