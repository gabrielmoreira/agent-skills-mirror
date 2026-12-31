# The funnel and its blind spots

## Map the funnel

Two common shapes. Pick the one that matches how new accounts arrive, or mix them.

### Self-serve (most products)

| Step | Checklist title | Recorded as | Where to read it |
|---|---|---|---|
| 1 | Visit | `site_visit` | web analytics |
| 2 | Sign up | `account_created` | analytics event and database |
| 3 | Activate (the core action) | `first_core_action` | same |
| 4 | Retain (back in week 4) | `active_week_4` | derived from activity |
| 5 | Pay | `subscription_started` | billing records |

### When invites are your main acquisition path

| Step | Checklist title | Recorded as | Where to read it |
|---|---|---|---|
| 1 | Set up your account | `account_created` | analytics event and database |
| 2 | Connect or create the first thing | `first_item_created` | same |
| 3 | Invite someone | `first_invite_sent` | same |
| 4 | The invited person joins | `first_invite_accepted` | same |
| 5 | Do the core action together | `first_core_action` | same |

Replace the rows with your product's real steps and event names. Read them from the code, not from a slide.

## Headline rates

- **Activation:** accounts that reach the core action within N days of creation. Pick N from the data, or start with
  14 and revisit.
- **Visit to sign-up and sign-up to paid:** for self-serve products.
- **Invite conversion (when invites are your main acquisition path):** invites accepted over invites sent.
- **Invited-to-owner conversion (same):** invited users who later create an account or project of their own.
- **Time to value:** median time from account created to the core action.

## Blind spots to check every time

- **Derived steps** computed from data but never sent as events. They only exist in the database.
- **Events with no call site.** Search the code for each tracked event. Defined is not sent.
- **Identity resets.** If analytics keeps nothing on the device before sign-in, a reload starts a new anonymous id
  and pre-sign-in funnels break.
- **Test and internal accounts.** Exclude them and say you did.
- **Privacy settings.** Know what your analytics is allowed to collect. Never widen it for a growth read.
- **Small numbers.** Below a few dozen accounts per step, report counts, not percentages.

## Retention read with small numbers

A weekly cohort table. Rows are sign-up weeks, columns are weeks since sign-up, cells are counts of accounts active
that week.

| Signup week | New accounts | Week 1 | Week 2 | Week 3 | Week 4 |
|---|---|---|---|---|---|
| `<week>` | `<n>` | `<count>` | `<count>` | `<count>` | `<count>` |

How to read it:
- Show counts, not curves, until each row has a few dozen accounts. Add the share only beside the count.
- Read down a column to see if newer cohorts keep better than older ones at the same age.
- A flat tail (counts stop falling) is the first sign of retention. A tail that keeps falling means no keeper yet.
- Mark the week a change shipped. Compare rows before and after, and say what else changed.
