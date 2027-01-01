# The first 50 accounts, for one person

You have about ten good first messages in you each week. This page decides who gets them. The points are a starting guess,
not research: after 20 contacts `scripts/first_accounts.py` shows which signals went with a reply in your own list.

## The five signals, and where each one is found

Two minutes for each account and signal, then write unknown. Google reads `site:` and quotes, with no space after `site:`
([Google](https://support.google.com/websearch/answer/2466433), read 31 Dec 2026).

| Signal | Points | Look here first | Then paste this | It is a no when |
|---|---|---|---|---|
| Came to you | 4 | sign-up list, inbox, booking page | your inbox: `from:their-domain` | you wrote first |
| Has the problem (`problem_seen`) | 3 | their jobs page: a task your product does is in an advert | `site:their-domain ("<how they would write it>" OR "<the tool they do it with>")` | you only think a company like this must have it |
| Something just happened (`trigger_seen`) | 3 in 30 days, 1 up to 90 | their news or blog page, newest first | `"Their Name" (opens OR hires OR moves OR launches)`, then Tools, Past month | it is older than 90 days or does not touch the problem |
| Can pay alone (`pays_seen`) | 2 | their team page: who is this person, how many people work there | `site:their-domain (team OR about OR founder)` | three people must agree |
| Warm route | 2 | your own contacts | the name of the company in your mail and your phone | "we met once" |

**Can this person pay alone?** A rule of thumb, not research. Compare your price for a year with who they are:

| Your price a year | Alone, most likely | Unknown until you ask |
|---|---|---|
| under 500 | anybody who leads something | an assistant or a student |
| 500 to 5,000 | the owner up to 50 people, a head of department above | a team lead in a big company |
| above 5,000 | the owner up to 20 people | everybody else: ask "who else would look at this with you?" |

**A yes needs a place.** Write the link, or where and when: `their mail 2026-03-02`. With these columns in the file the script
turns a yes with no place into unknown. That is the check that keeps wishes out of the list, yours and the AI's.

The most is 14. The cut-off is 7. Two rules stand above the points:

- **No visible problem, no message.** A big name with no trigger, no introduction and three people who must agree is the
  most common way to lose a month.
- **No permission, no message.** `may_contact` is no: the account never gets on the list. Rules on writing to strangers
  differ by country and by channel: a professional checks yours.

A question mark is worth more than a guess. With `--words "monthly report, spreadsheet"` the script prints the search to
paste for each open question. It lists the accounts where one answer would lift them over the
cut-off, so you look up that one thing and nothing else.

## The week

| Day | What | Limit |
|---|---|---|
| Monday | Fill in new rows, look up the open questions, run the script | 1 hour |
| Tuesday to Thursday | Write to the accounts on the list, a few each day | 10 new accounts |
| Friday | One follow-up to those who did not answer after a week. Record `contacted_on` and `replied` | one follow-up, then stop |

Fewer than ten over the cut-off? Send fewer. Use the hours to find better ones: ask each person who replied who else has
this problem.

## The first line, by the strongest signal

- **Came to you:** "You signed up on <day>. What were you hoping it would do for you?"
- **Something just happened:** "I saw that you <event>. When that happens, <the problem> usually gets worse. Is that so at
  your place?" Say "usually" only if you have seen it.
- **Warm route:** "<Name> said I should ask you how you handle <the problem>." Only when <Name> has agreed.
- **Only the problem:** "On <page> it says <their words>. How do you do that today?"

One question, no attachment, no price unless they ask. If they ask, answer.

## After 20 contacts

1. Run the script and read WHAT YOUR OWN REPLIES SAY. It counts replies with and without each signal.
2. A signal that does not help in your list: halve its points in the script's `POINTS` line.
3. Under 2 replies from 20 accounts over the cut-off: the list is not the problem. Change the first line or the offer.
4. Write down why each no was a no. Three times the same reason is a product question.

The number 20 is a rule of thumb. It is enough to notice a signal that does nothing, too few to prove one that works.
