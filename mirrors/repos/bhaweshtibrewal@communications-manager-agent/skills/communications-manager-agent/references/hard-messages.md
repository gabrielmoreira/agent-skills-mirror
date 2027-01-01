# Hard messages: the notes you cannot take back

Six notes a founder sends once and is remembered for. Each has the order of facts, who hears first, a version that does
harm and one that is ready to change. Every company, person and figure here is invented.

## The order that holds for all six

1. **The news, in the first two sentences.** With the figure and the date.
2. **What it means for this reader.** Money, access, data, job.
3. **Why**, in one or two sentences, with "I" or "we" as the one who did it.
4. **What you do about it** and by when.
5. **What the reader can do now**, with the last day to do it.
6. **A person to answer to.** A name and an address that is read.

Never write: "we are excited", "a small number of users", "sorry if", "for any inconvenience", "mistakes were made", "this
will never happen again", "after careful consideration". Each one hides the size, the owner or the news.

## Who hears first

| Note | First | Then | Last | Public post |
|---|---|---|---|---|
| Price rise | the customers whose own price is unusual, one by one | every paying customer, same hour | people on trial | no, change the price page the same day |
| Outage or lost data | the customers it hit, while it is going on | everyone else once it works again | investors, if it was over a day or data was lost | a status line at once |
| Missed target | your lead investor, by phone | all investors, one email | the team, the same day | no |
| Layoff | each person who goes, in a private talk | everyone who stays, within the hour | investors and partners | only if someone asks |
| Co-founder leaves | the board and the lead investor, together | the team | customers who knew them by name | one line, agreed by both |
| Shutdown | the team and the investors | paying customers | everyone with data in the product | yes, after the customers |

Anyone who would be hurt to read it in public hears it from you before that.

## The 24 hours before a send

An outage note does not wait: send three true lines in the first half hour, then the full note when it is over. The other five
follow this clock. The hours are a rule of thumb.

| Hours before | Do | Stop if |
|---|---|---|
| 24 | Write the facts list: each figure, date and amount with where it comes from | a figure is a guess |
| 20 | Draft with the text below. Run `note_lint.py note.md --genre hard --about price` (or `outage`, `missed`, `layoff`, `leaving`, `shutdown`) | a part is missing |
| 18 | Read the contract or terms with those customers, investors or staff. Ask a professional about the points below | the terms ask for more notice than you give |
| 12 | Sleep, or leave it for a meal. Read it out loud once | you would not say a line to their face |
| 4 | Write the five questions you do not want and a two-line answer to each | you have no answer on money or data |
| 2 | Tell the "First" column by phone or one to one | one of them learns you something new |
| 0 | Send early in the day, early in the week, from your own address. Not on a Friday afternoon | you are not free to answer for the next four hours |
| +4 | Answer every reply yourself. The same question three times means the note was not clear: send one correction | |

## 1. Price rise

First do the sum. Customers you can lose before the rise earns nothing = customers x (1 - old price / new price), rounded
down. With 140 customers going from $19 to $25: 140 x (1 - 19 / 25) = 33.6, so 33. If you expect to lose more, do not send.

**Does harm**

> We're excited to share some updates to our plans! To keep giving you the best experience, we are adjusting our pricing
> to reflect the value we deliver. We apologise for any inconvenience.

**Ready to change**

> Subject: Your price goes from $19 to $25 on 1 March
>
> Hi Dana,
>
> From 1 March your plan costs $25 a month. Today you pay $19. Nothing changes before that date and you do not have to do
> anything to stay.
>
> The reason is plain. I set $19 two years ago when the product only took bookings. It now sends the reminders too, each of
> those texts costs me money and at $19 I lose on the busiest shops.
>
> If you want to keep $19 for another year, switch to yearly billing before 28 February: $228 for the year. If $25 is too
> much, cancel in Settings before 1 March and you pay nothing more. Your client list exports as one file on the same page.
>
> I read every reply to this address.
>
> Mira

Keep an old price for everyone only if the sum above still works without them.

## 2. Outage or lost data

**In the first half hour**

> Bookings have been down since 09:10. Reminders already scheduled still go out. I am on it and will write again at 10:00,
> fixed or not.

**Does harm**

> Some users may have experienced intermittent issues this morning. This has now been resolved. We take reliability very
> seriously and this will never happen again.

**Ready to change**

> Subject: Bookings were down for 2 hours 20 minutes today
>
> Hi Dana,
>
> Today from 09:10 to 11:30 nobody could book with you online. 61 of our 140 shops had their page opened in that time, yours
> was one of them. No booking made before 09:10 was lost.
>
> I caused it. I changed the database at the start of your working day and had not tested the way back.
>
> Two things are different from today. Changes go in after 21:00 and I run the way back on a copy first. The page now
> shows your phone number when booking is down.
>
> Please look at your calendar for today and call anyone you expected. Your next bill is $5 lower. You do not need to ask.
>
> Reply here or call me, my number is below.
>
> Mira

If personal data was lost, seen or taken, stop and read "Before you send" below: other people may have to be told, on a clock.

## 3. Missed target

**Does harm**

> Q3 was a quarter of learning. While the top line came in slightly below plan, we are incredibly bullish about the pipeline.

**Ready to change**

> Subject: Q3: $41,000 against a plan of $60,000
>
> Hi all,
>
> We closed Q3 at $41,000 in new yearly revenue. The plan was $60,000. We missed it by $19,000, just under a third.
>
> Two deals worth $14,000 moved into next year because I offered a trial with no end date. The other $5,000 is new sales we
> did not make: I spent September on the product and made 12 calls in place of 40.
>
> Cash is $212,000. At $26,000 a month that is 8 months, to the end of May.
>
> From Monday every trial ends after 14 days and I make 10 calls a week before I open the editor. If October is under
> $15,000 I cut the contractor budget on 1 November, which gives us 2 more months.
>
> One ask: I need two introductions to groups that own more than five shops. Who comes to mind?
>
> Mira

Give the target, the result, the gap, the cash and the date it ends. A miss without the cash line makes them ask.

## 4. Layoff

The person who goes hears it from you, alone, before any text exists in a shared place. Say it in the first minute.

**Does harm**

> As we enter an exciting new chapter, we have made the difficult decision to right-size the organisation.

**What you say to the person**

> "I have bad news. Your job here ends on 31 March. It is because we have money for five people and not for seven, it is
> not about your work. You are paid until that date and for four weeks after. I will write that down for you today. What do
> you want to ask me first?"

**To everyone who stays, within the hour**

> Today I told Sam and Priya that their jobs end on 31 March. They know, and they said I may tell you.
>
> We have 6 months of cash with seven people and 9 with five. I hired ahead of sales last spring. That was my call, not
> theirs.
>
> They are paid until 31 March and for four weeks after. Nobody else is leaving and I do not plan more cuts. If sales in
> the next quarter stay under $15,000 a month, I will tell you before I decide anything.
>
> I am at my desk all afternoon. Come alone or together.
>
> Mira

Never write "no more cuts". Write the number that would change it.

## 5. A co-founder leaves

Both read the text before anyone else does. One text, two signatures, no second version told in private.

**Does harm**

> Jonas is moving on to pursue new opportunities. We thank him for his contributions and wish him all the best.

**Ready to change**

> Subject: Jonas leaves on 30 April
>
> Hi all,
>
> Jonas leaves the company on 30 April. We wrote this together.
>
> We want different things from the next two years: I want to stay with small shops, he wants to build for chains. We
> tried for four months to do both.
>
> Until 30 April he hands over the booking engine to Priya, who has worked on it since last year. From 1 May technical
> questions go to her. Nothing changes in your contract, your price or your data.
>
> Ask either of us anything. jonas@ and mira@ both work until the end of April.
>
> Mira and Jonas

Do not say what happens to his shares, and do not hint. Send that to investors only, after the papers are signed.

## 6. Shutdown

**Does harm**

> It has been an incredible journey. Today we are saying goodbye. Thank you for being part of our story.

**Ready to change**

> Subject: We close on 30 June. Take your data out before then
>
> Hi Dana,
>
> We close on 30 June. Until that day everything works as it does now. After it, the booking page and your login are gone.
>
> You are not charged again from today. If you paid for the year, the months after 30 June come back to your card by 15 July.
>
> Before 30 June: open Settings, press Export and save the two files, your clients and your bookings. On 31 July we delete
> what we hold. Two other tools read these files, they are listed on that page. I am paid by neither.
>
> We close because 140 shops at $25 do not pay for two people and I did not find a way to reach more of you in time.
>
> I answer this address until 31 July.
>
> Mira

Give at least 60 days if the product holds people's work (a rule of thumb) and say the last day in the subject.

## Before you send: points for a professional

General information, not legal advice. Laws differ by country, state and contract. A professional checks your case. Links read on
31 December 2026.

| Note | Point to check | Source |
|---|---|---|
| Personal data lost or seen (EU) | The regulator hears "not later than 72 hours after having become aware of it" where feasible, unless a risk to people is unlikely. People at high risk are told "without undue delay" | GDPR articles 33 and 34: https://eur-lex.europa.eu/eli/reg/2016/679/oj |
| Layoff (United States) | The federal notice law covers employers with 100 or more employees (part-time staff not counted). It asks for 60 days of notice. States can have their own | 20 CFR 639.2 and 639.3: https://www.law.cornell.edu/cfr/text/20/639.3 |
| Layoff (Great Britain) | 20 or more redundancies within 90 days at one workplace need collective consultation: 30 days before the first one takes effect, 45 days from 100 | https://www.gov.uk/staff-redundant/redundancy-consultations |
| Price rise on a subscription | How many days before, in what form and whether a yes is needed. California sets its own window in Business and Professions Code 17602. **Not confirmed here:** the page refused our reader, so look it up | https://leginfo.legislature.ca.gov |
| Missed target or shutdown | What your investment papers oblige you to report, and when. Who is paid first when money is short | your own papers, then a lawyer |
