# Patterns: errors, empty states, notices, agent messages and emails

## Error or refusal

Say three things: what happened, why (if it helps) and what to do next.

| Weak | Better |
|---|---|
| Something went wrong. | We could not save your changes. Check your connection and try again. |
| Invalid input. | Enter a date after today. |
| Permission denied. | Only workspace admins can delete projects. Ask an admin or request access. |

## Error for an AI agent or API client

Agents read these literally and act on them. Make each one self-contained.

- One sentence for one condition. Name the field or resource.
- Say what the caller may do next: retry after a time, change a parameter, ask a person.
- Include a stable machine-readable code next to the sentence.
- Never include secrets, internal paths or stack traces.

```
{ "error": "rate_limited", "message": "Too many requests. Retry after 09:00 UTC." }
{ "error": "missing_field", "message": "The field 'due_date' is required for tasks with an assignee." }
{ "error": "not_permitted", "message": "This key can read projects but not delete them. Use a key with delete access or ask a workspace admin." }
```

## Empty state

- Say what will be here and how to fill it.
- One primary action.
- "No invoices yet. Create your first invoice and it will show here." [Create invoice]

## Loading

- Short and specific when it takes more than a moment. "Importing 240 contacts..."
- For long jobs, say they can leave and how they will know when it is done.

## System notice (a message the product posts in a feed or log)

Say what happened, who is affected and what still works.

- "Syncing is paused for this workspace until 06:00 UTC on 3 March. You can still view and edit items. Changes will
  sync when it resumes."
- Write times in UTC with the date if the notice is stored and read later.

## Usage limit

- What limit was reached, what stops working, what still works and how to continue.
- No surprise. Warn before the limit when possible.

## Confirmation dialog for a destructive action

- **Title:** the verb and the object. "Delete "{projectName}"?"
- **Body:** the consequence in plain words. What is lost, what can be recovered and for how long.
- **Confirm button:** the verb and the object again. "Delete project", never "Yes" or "OK".
- **Cancel button:** what keeps things as they are. "Keep project" or "Cancel".
- Ask only for actions that cannot be undone. For actions that can be undone, act and offer "Undo" instead.

## Success message

- Say what happened, with the object. "Invoice sent to 3 people."
- Only when the result is not already visible. A row that appears in the list needs no toast.
- Offer the next step if there is a common one. "View invoice".
- Announce it to screen readers (see `accessibility-text.md`).

## Product email

- **Subject:** short, a fact about the reader's account or work. "Your export is ready".
- **First two lines:** the one action, with the button or link.
- **One action per email.**
- **Transactional emails** (reset, verification, receipts, approvals) are never delayed or hidden by marketing settings.
- **Footer:** why they got it and how to change their settings.
- Emails sent under a real person's name need that person's approval of every word.
