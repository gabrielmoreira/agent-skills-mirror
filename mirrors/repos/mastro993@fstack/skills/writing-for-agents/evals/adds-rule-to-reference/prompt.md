---
tags: [writing-for-agents]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

add this to our payment-webhooks skill in repo/.agents/skills/: adyen sends AUTHORISATION and CAPTURE with the same pspReference, so deduping on pspReference alone drops the capture. it has to be pspReference + eventCode. we lost 40 captures to this last week

Input files: repo/.agents/skills/payment-webhooks/
