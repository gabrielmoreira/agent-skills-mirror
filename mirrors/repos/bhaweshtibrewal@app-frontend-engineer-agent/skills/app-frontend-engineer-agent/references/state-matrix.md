# State matrix

Fill one matrix per screen before you build it. Every row is built and every row has a test. Words come from the
UX writer or the design source. Never write them yourself.

| State | When it happens | What shows | The words | The test |
|---|---|---|---|---|
| Loading | Request in flight | Skeleton in the final layout, no spinner over content | none, or a short label for slow loads | Mock a slow response. Skeleton visible, no layout shift after |
| Empty | Route returns zero rows | Short message plus the one next action | from the UX writer | Mock an empty list. Message and action present |
| Error | Route fails or times out | Message in place of the content, a retry button | from the UX writer | Mock a 500. Retry calls the route again |
| Partial | Some parts load, one fails | The parts that loaded, an inline error on the failed part | from the UX writer | Mock one failing call. The rest still render |
| Success | Data arrives | The real content | from the design | Snapshot or role-based assertions on the content |
| No permission | Route returns 403, or the role cannot act | Read-only view, or a message with who to ask | from the UX writer | Sign in as a viewer. Actions hidden or disabled with a reason |
| Offline | The browser is offline | A banner. Forms keep their input | from the UX writer | Set the browser offline. Input survives, a banner shows |

Rules:

- Never show raw server error text to the user.
- A disabled control always says why (a tooltip or a short line next to it).
- If a state cannot happen on this screen, write "n/a" and one line on why.
