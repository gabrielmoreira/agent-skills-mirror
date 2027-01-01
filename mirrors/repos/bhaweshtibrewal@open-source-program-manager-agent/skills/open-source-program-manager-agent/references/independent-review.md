# One independent review

The author has read the text too often to see it. One fresh reviewer, once, catches what the checks miss.

## Who reviews

- A reviewer who did not write or clean the item. A human or a fresh agent session.
- Read-only. The reviewer reports. The author fixes.
- One reviewer per item. More reviewers add cost and rarely add findings at this stage.

## Reviewer card

```text
Review <repo> before it goes public. Read only.

What it must do: <one line on the tool's job>
Threat model: a stranger reads every file, image, metadata field and commit. They must not learn any private name,
customer, account, host, path, number or secret. They must not find material the publisher has no right to share.

Check:
1. Leaks: names, brands, customers, people, ids, internal numbers, dates from private work, paths, hosts, emails.
2. Rights: copied wording or code from third-party projects; non-commercial or unlicensed material; missing notices.
3. Claims: support for tools or platforms that were not tested; invented numbers; promises the code cannot keep.
4. Safety: anything that could harm a user who runs it (deletes, network calls, credentials handling).
5. Release files: licence, notice, readme, changelog, citation, llms.txt, metadata, CI.

Do not read: <private source paths>. Judge the repo as a stranger would.

Report each finding on one line:
FILE:LINE, severity (high, medium or low), the issue, the fix.
End with CLEAN or HOLD.
```

Give the reviewer the code and the threat model, never the author's own conclusions. A reviewer handed the author's
summary tends to confirm it.

## After the review

- Fix every high and medium finding. Fix low findings or say why not.
- One fix round. Then re-run the release check and the secret scan.
- A second full review only when the fix round changed more than the findings asked for.
- Record the result in the release report: reviewer, date, CLEAN or HOLD, findings fixed.

## When a review is mandatory and wider

Security tools, anything that handles credentials and anything that could be misused get a security-focused review as
well. Tools with offensive uses need consent-only framing and a clear scope statement before release.
