# Deadlines and severity

Use this to build the deadlines table for a support queue. Fill it from your own pages. Never copy a deadline from
another company: the law, your terms and your promises decide it.

## Where to find your deadlines

| Source | What it often sets |
|---|---|
| Privacy policy | how fast you answer data access, correction, deletion and portability requests; how fast you acknowledge a privacy complaint |
| Terms of service | how fast you act on abuse or content complaints; any grievance officer duty |
| Security contact page (security.txt) | how fast you acknowledge a vulnerability report |
| Service level agreement | first reply and resolution times by severity for paying customers |
| Local law | extra clocks for content takedown, official orders or breach notice |
| Your own team target | first reply time for everyday questions |

## Table template

| Kind | Acknowledge by | Resolve by | Source (page and section) | Who decides and sends |
|---|---|---|---|---|
| Everyday question | | | team target | |
| Bug | | | team target or SLA | |
| Data rights request | | | privacy policy | |
| Privacy complaint | | | privacy policy | |
| Content or abuse complaint | | | terms | |
| Security report | | | security contact page | |
| Official order | | | legal runbook | |

A clock runs from when the message was received, not from when someone first read it. Write the received time from
the message itself.

## Four severity levels

| Level | Meaning | Example | Path |
|---|---|---|---|
| Urgent | No agent may hold it. Short legal clock, misuse, data exposure, full outage, a legal deadline at risk | "someone is impersonating me in your product" | Tell the named owner within minutes. Draft the acknowledgement after. |
| High | One customer blocked | cannot sign in; an invite fails | Reply today using the bank, or file a reproduction. |
| Normal | How-to question, or a bug that has a workaround | "how do I add a teammate?" | Reply by the next working day using the bank. |
| Feedback | Asks for a new capability | "can you add audit export?" | Log it in the feedback list. It goes in the weekly digest. |

## Escalation note

```
URGENT · <kind> · received <date time, timezone>
What: <one line, no personal data>
Clock: <deadline and source>
Who must act: <role>
What is ready: <draft acknowledgement, steps, links>
```
