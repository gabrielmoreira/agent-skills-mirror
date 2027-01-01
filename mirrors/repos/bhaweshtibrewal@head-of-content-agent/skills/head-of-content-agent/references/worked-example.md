# Worked examples (invented)

## One founder, four hours a month

Chairside sells booking software to dental clinics. The founder writes alone and has four hours a month for content. The
company and the numbers are invented. Both files are in the repo's `examples/` folder.

**Minutes 1 to 3.** `content_audit.py Pages.csv` on the export: 9 pages, 3 to work on.

**Minute 4.** The agent asks for a list of posts with a yes or no for "still true". With `--log posts.csv`:

| # | Page | Mark | Why | Extra clicks |
|---|---|---|---|---|
| 1 | /blog/text-reminders | Fix | the feature was removed | |
| 2 | /blog/reduce-no-shows | Title | 0.5% against 3.0% on similar pages | up to 113 |
| 3 | /blog/cost-of-a-missed-appointment | Push | position 11.3 | up to 69 |
| 4 | /blog/dental-cancellation-policy-template | Merge | two addresses for one template | |
| 5 | /blog/online-booking-tips | Retire | no impression, 345 days old | |

An eye would have missed two things: /blog/reduce-no-shows was split over two rows in the export (one with `#reminders`)
and the cancellation template exists twice.

**The month.** Facts 30 minutes, title and opening 60, the missed appointment page 90, merge and redirect 40. That is 3 hours
40 minutes. No new post this month: nothing new would bring 113 clicks that fast. /blog/online-booking-tips waits.

**The new title.** Before: "Reducing no-shows: a guide". After: "How to cut no-shows at a dental clinic: 5 messages to copy". First
line: the message to send 24 hours before. In 28 days the same export is read again.

## A small team

Company A sells booking software to small dental clinics. Everything below is invented to show the method.

## 1. State check and capacity

- The blog publishes from Markdown files in the site repo.
- Claims register has 14 cleared claims. One feature (text reminders) is on hold.
- One content writer at 2 pieces a week. No technical writer.
- Capacity: 8 slots in the month, minus 2 kept free = 6 working slots.

## 2. The audit that opens the month

| URL | Impressions | Clicks | Click rate | Sign-ups | Facts true? | Mark |
|---|---|---|---|---|---|---|
| /blog/reduce-no-shows | 4,200 | 21 | 0.5% | 3 | Yes | Refresh (title) |
| /blog/text-reminders | 900 | 40 | 4.4% | 6 | No (feature on hold) | Fix today |
| /blog/front-desk-checklist | 2,100 | 63 | 3.0% | 9 | Yes | Fine |
| /blog/online-booking-tips | 30 | 0 | 0% | 0 | Yes | Merge into /blog/reduce-no-shows |

- /blog/text-reminders was fixed the same day: the claim was removed and the correction logged.
- Refresh of /blog/reduce-no-shows takes one slot. The merge takes half a slot.

## 3. The calendar

| Reader question | Type | Owner | Status | Publish date |
|---|---|---|---|---|
| How do I cut no-shows at my clinic? (refresh) | Article | Writer | Briefed | 8 March |
| What should a dental front desk check each morning? | Checklist | Writer | Briefed | 12 March |
| How much do missed appointments cost a clinic? | Article | Writer | Idea | 19 March |
| How do I move my clinic to online booking? | Guide | Writer | Idea | 26 March |

Two rows the founder asked for moved to next month because they did not fit the 6 slots.

## 4. One brief, edit and publish

- Brief for "How much do missed appointments cost a clinic?": reader is the clinic owner; the gap in the top results is
  that none shows the sum; claim allowed: "email reminders go out 24 hours before".
- Line edit and claim check came back with two fixes: a number with no source was cut and a long sentence was split.
- The final edit passed. The page went live on 19 March and was logged.

## 5. Repurposing pack

- Newsletter: "A missed slot costs more than the fee. Three things clinics do about it."
- Social posts: the cost sum, the 24-hour reminder habit and the waitlist tip.
- Video script: 45 seconds, one clinic's week in numbers (labelled as an example).

## 6. Report to the owner

Checked 4, fixed 1, refreshed 1, merged 1, retired 0. New pieces: 3. The refreshed page will be read again in 28 days.
