# Public-page product teardown

Use this when someone asks what a competitor or a candidate partner runs on, how it prices and how it describes
itself. You read only what any visitor's browser already receives. You never log in, never probe and never take apart
code.

## The line you do not cross

Before you start, write one line at the top of the teardown file:

`Scope: public pages only. Robots rules read on <date> and followed. No login, no form submits, no code unpacking, no
API calls beyond what a normal page load makes.`

- Read the site's robots rules first. If a path is disallowed for automated readers, you do not fetch it.
- Fetch at a human pace: a handful of pages, a pause between them. Never crawl a whole site.
- If a page asks you to sign in or solve a challenge, stop there. Note "behind sign-in" and move on.
- Do not unpack scripts, decode bundles, replay network calls or guess hidden endpoints. That is out of scope for
  this skill.
- Anything that looks like a leaked key or private data: do not copy it into your notes. Tell the owner that the page
  shows something sensitive and leave it at that.

## What to read

| Area | Where it shows | What to record |
|---|---|---|
| Hosting and delivery | the response headers of the home page | the host or edge network named in headers, if any, marked "from headers" |
| Site build | visible page source and file paths | the framework or site builder it hints at, marked "inferred" |
| Search and AI readiness | title, description, link previews, structured data, sitemap, robots rules, any plain-text summary file for AI readers | present or absent, with the URL |
| Pricing | the pricing page | the pricing unit (per seat, per use, per project, flat), entry price, free tier limits and any "talk to sales" gate |
| Positioning | home page hero, page titles, the about page | the one-line claim, who it says it serves and the words it repeats |
| Proof | logos, case studies, numbers on the page | what is shown, never what it implies |
| Paths to buy | sign-up, trial, demo, contact | what a visitor is asked to do first |

## How to capture

1. Save the served HTML of each page you read, plus a full-page screenshot, into `teardown/<company>-<date>/pages/`.
2. Save the response headers of the home page as a text file next to it.
3. For each row above, write the finding and the file it came from.
4. Label every finding: `seen` (on the page as shown), `from headers` or `inferred` (a reasonable guess from a hint).
   An inferred item is never written up as fact.
5. Re-read your first guesses at the end. A matching word in a file is a lead, not proof. Correct anything you cannot
   back with what you saved.

## The write-up

```
TEARDOWN: <company> <date>
SCOPE: public pages only, robots read on <date>
ONE-LINE CLAIM: <their words, quoted, with page>
WHO IT SERVES: <as stated>
PRICING UNIT: <unit> | ENTRY: <price, date> | FREE TIER: <limits or none>
BUILD: <host from headers> | <framework, inferred>
SEARCH AND AI READINESS: <present / absent list>
PROOF SHOWN: <items>
FIRST ASK OF A VISITOR: <sign up / trial / demo / contact>
WHAT WE CAN LEARN: <three lines at most, each tied to a finding>
NOT CHECKED: <anything behind sign-in or out of scope>
FILES: <folder>
```

Add the pricing and positioning rows to the competitor register (workflow step 8) with the same date. When two
teardowns of the same company differ, keep both with their dates.
