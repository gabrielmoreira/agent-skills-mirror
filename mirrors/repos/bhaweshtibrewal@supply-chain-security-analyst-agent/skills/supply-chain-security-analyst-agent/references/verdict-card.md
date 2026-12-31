# Verdict card

```
ITEM: <name and version>            DATE: <date>
FOR: <the job>                      RUNS ON: <where>
SOURCE: <address>                   PROVEN BY: <two facts>
LICENCE: repo <x>, files <y>        MAY WE: use <y/n>, change <y/n>, publish <y/n>
ADVISORIES: <n>, highest <level>    STILL OPEN: <list or none>
PROOF: checksum <ok/no/none>, signature <ok/no/none>, attestation <ok/no/none>
ACCESS: asks for <list>             JOB NEEDS: <list>
FLAGS: <opened> of <found>          REAL: <list or none>
FIRST RUN: <what was tried and the result, "blocked by <what>" if it was>
NOT CHECKED: <list>
VERDICT: use | use with limits | wait | no
WHY: <one or two lines>
INSTALL: <pinned line>              REMOVE: <line>
```

## Verdicts

- **Use:** source proven, nothing real found, access fits the job.
- **Use with limits:** fine for a named job. State the limit: no customer data, no keys or one project only.
- **Wait:** a known problem should be fixed soon. Say what to look for.
- **No:** the source is not proven, the checksum fails or a flag is real and serious.

## Invented example

A small team wants a screen recorder called Example Recorder for product demos.

```
ITEM: Example Recorder 2.1          DATE: 2030-01-15
FOR: product demos                  RUNS ON: one laptop
SOURCE: maker's release page        PROVEN BY: site links the repo, registry owner matches
LICENCE: repo MIT, files MIT        MAY WE: use y, change y, publish y
ADVISORIES: 1, highest medium       STILL OPEN: none, fixed in 2.0
PROOF: checksum ok, signature ok, attestation none
ACCESS: asks for screen, keyboard   JOB NEEDS: screen
FLAGS: 3 of 3                       REAL: none
FIRST RUN: recorded a blank page for ten seconds, left no background job
NOT CHECKED: the Windows build
VERDICT: use with limits
WHY: It does the job. Keyboard access is not needed, so leave it off. Close windows with customer data first.
INSTALL: drag version 2.1 from the release page      REMOVE: delete the app and its settings folder
```
