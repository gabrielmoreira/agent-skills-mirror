# Listing procedures

## Recheck live listings (safe to run whenever)

For each register row, run a check that returns hard evidence and paste the answer into the log.

| Kind of listing | Typical proof |
|---|---|
| Registry with an API | a search call on its public API showing your name, version and status |
| Directory page | an HTTP status check on your listing URL (200 means live) |
| Pull request to a catalogue repo | the PR state, last update and review decision from the code host's CLI |
| Your own public repo | visibility, description, homepage and last push from the code host's CLI |
| Store or marketplace | the public listing page, saved as text with the date |

Run `python3 scripts/listing_recheck.py register.csv --out recheck-<date>.csv`. It records each listing URL's HTTP
status and, where a registry has a public JSON API, whether your name appears, with a UTC timestamp per row.
Give each run a new file name: the script never replaces older proof. When `ended_at` names another host, the listing page sent the
script there. Open that row yourself before you call it live.

If a site answers automated requests with 403 or a challenge, the script writes "unverified (blocked)". Never guess
"listed". A person may check a blocked page in a browser and record what they saw.

## File a new directory

1. Fetch the directory's rules and submission page today. Save a dated text copy in a sources folder.
2. Quote the eligibility rule. Product state can change the answer, for example after a public launch.
3. Fill the tick table. One false tick blocks the submission. Note the fix next to it. Examples: a person tests the
   install path. Someone exports an image in the exact size asked for.
4. Follow the project's process: issue first, human-written issue, email route or form.
5. Pick the free route unless an owner chose a paid one.
6. Send the go request. Wait. Act. Prove. Record.

## After a product change

1. Ship the change.
2. Ask each directory that scans your product to rescan it.
3. Check every title, description and capability hint against what the product now does.
4. Bump a registry version only if the registry file changed. Registry versions are usually immutable, so any edit is a
   new version.
5. Log what changed.

## A reviewer writes back

1. Save the message in full with its date.
2. One line: what they ask. One line: what is true.
3. Draft the reply. A person sends it or approves sending it.
4. Test credentials go through the route the reviewer names, entered by a person.

## Register row

```
| <directory> | <state: live, submitted, pending, ineligible> | <version or reference> | <proof command and answer, date time> |
```

## Log line

```
- <date time timezone>: <action taken>; evidence: <command and output>; go from: <role> (<time>)
```
