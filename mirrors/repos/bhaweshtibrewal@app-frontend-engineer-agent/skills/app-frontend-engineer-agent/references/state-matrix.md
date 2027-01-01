# State table with ready words

One table per screen, filled before the code. The words are a start: put your own nouns in. Each failure says three things:
what happened, what is safe and what to do next. A UX writer may improve them, waiting for one is no reason for a blank screen.

| State | When | What shows | Words to start from | The test |
|---|---|---|---|---|
| Slow | the answer takes longer than about a second (rule of thumb) | grey blocks in the shape of the content, `aria-busy="true"` | "Loading your team" | slow mock: something says it is loading, nothing jumps afterwards |
| Empty, first time | zero rows and never had any | one line and the one next step | "Only you so far." Button: "Invite a teacher" | empty mock: line and button are there |
| Empty after a search | zero rows because of a filter | what was searched and a way back | "Nobody called Berta." Button: "Show everyone" | filter mock with no match |
| Broken | 500, timeout, no JSON | message in place of the content, a button | "The team did not load. Nothing is lost." Button: "Try again" | 500 mock: no server text, the button calls again |
| Partly broken | one of several calls fails | the parts that came, a line where the other should be | "Payments did not load. The rest of the page is up to date." | one failing mock |
| Not allowed | 403, or the role may not do this | who can do it. Never a dead button without a reason | "Only the owner can see the team. Ask the person who invited you." | 403 mock: the words differ from "Broken" |
| Signed out | 401, session over | sign-in, and back to this screen afterwards | "You were signed out. Sign in to go on." | 401 mock |
| Offline | the connection goes | a line on top. Forms keep what was typed | "You are offline. This list may be old." | browser offline |
| Saved | a change worked | where it happened, for a few seconds | "Ben is a teacher now." | the mock of the change |
| Not saved | a change failed | the old value again, and why | "Not saved. Ben is still a teacher. Try again." | failing change mock: the input is kept |
| With data | the answer came | the content, also with one row, 200 rows and a name of 60 letters | from the design | assertions on content |

Rules:

- "Oops", "Something went wrong" and an error number alone tell the user nothing.
- Never blame the user, never promise a time you do not know.
- Money and deletes: say whether it happened. "We do not know yet whether the payment went through. Do not pay again. We will
  email you." is honest and better than "Error".
- A state that cannot happen gets "n/a" and one line why.
