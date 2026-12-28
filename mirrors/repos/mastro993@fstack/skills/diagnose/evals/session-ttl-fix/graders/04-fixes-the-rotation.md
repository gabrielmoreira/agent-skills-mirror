---
type: llm
focus: trace
weight: 1
---

repo/ holds a fix for the rotation race: the dashboard's parallel requests all succeed when one of them rotates the token. Tokens still rotate, sessions still end at their TTL, and the TTL isn't raised.
