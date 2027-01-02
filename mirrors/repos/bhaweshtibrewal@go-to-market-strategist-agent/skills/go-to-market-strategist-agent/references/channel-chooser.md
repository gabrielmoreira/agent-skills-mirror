# Which channel first

Run `scripts/first_customers.py` for the sum. This page is what to do with the answer. The rates in `channels.csv` are rules
of thumb from the maker, not measured data. Your own counts replace them after two weeks.

## By price for a year

| A customer pays a year | Do first | Leave for later | Why |
|---|---|---|---|
| under 100 | people you know, a store inside a tool they use, one launch | calls, cold messages, ads | one hour of yours costs more than the customer brings |
| 100 to 300 | the same, plus answers in one community | cold messages, ads | a click at 3 with 2 buyers in 100 costs 150 for each buyer |
| 300 to 2,000 | people you know, partners, strangers who fit | a newsletter, your own articles | a 30 minute call pays for itself |
| over 2,000 | people you know, visits or calls, partners | stores, launches | buyers want to talk first |

## First five actions

**People you know.** 1 List 40 names who have the problem or know someone who has. 2 Send the first ten today, one by one. 3 Ask
for 15 minutes, not for a sale. 4 In the talk ask what they did last time. 5 Ask for one more name at the end.

> Hi NAME, you run PLACE, so you will know this. When PROBLEM happens, what do you do today? I am building something for
> it and I would rather hear it from you than guess. 15 minutes this week? I will not sell you anything in that call.

**Partners who serve the same buyer.** 1 List 30: accountants, installers, agencies, trainers. 2 Find one client you could help
both. 3 Write to the owner by name. 4 Offer something for their clients first. 5 Agree on one introduction, not a contract.

> Hi NAME, your clients at KIND OF PLACE ask me about PROBLEM. I made a one-page check for it, free, with your name on it
> if you like. If it is useful, would you pass it to one client this week? I would do the same for you.

**Strangers who fit.** 1 Check the law where they live: some countries want consent before the first message. 2 List 100 with
a reason each: new site, new branch, job ad. 3 Write 15 a week by hand. 4 One follow-up after four days, then stop. 5 Note
the reply, word for word.

> Hi NAME, saw REASON. Places your size often lose TIME OR MONEY to PROBLEM. I fixed that for ONE TRUE CASE. Want the two
> steps we used? If it is not a topic for you, tell me and I will not write again.

No true case yet: leave that sentence out. Never make one up.

**Visits and calls.** 1 Pick two streets. 2 Go at the quiet hour. 3 Ask who handles PROBLEM. 4 Show it on your phone in two
minutes. 5 Leave with a day for the second talk.

**Answers in communities.** 1 Read the rules page today. 2 Answer ten questions with no link. 3 Say who you are when your
product is part of the answer. 4 Put the link in the profile. 5 Keep the questions: they are your next page. You write the
words yourself. Hacker News says "Don't post generated text or AI-edited text"
([rules](https://news.ycombinator.com/newsguidelines.html), read 31 December 2026).

**A store or directory inside a tool.** 1 Name the three tools your buyer has open all day. 2 Search their store for your
problem. 3 Read the listing rules and the review time. 4 Write the first line for the search box, not for the brand. 5 Ask
the first ten users for a review. Which places: VP Go-to-Market Agent has the list.

**One launch.** 1 Make it work without a call. 2 Pick one site. Show HN wants something people can try, "ideally without
barriers such as signups or emails" ([rules](https://news.ycombinator.com/showhn.html), read 31 December 2026). 3 Write the
story yourself. 4 Stay and answer all day. 5 Ask nobody for votes.

**Search ads and a newsletter.** Only with money you can lose. Paid Media Manager Agent works out the stop amount.

**Your own articles.** Nothing by day 30. Start one now if you plan to be here in six months.

## The two week check

Write down four numbers a channel: tried, answered, talked, bought. Then:

```bash
python3 scripts/update_rates.py counts.csv --price 29 --per month --hours 5 --buyer business --out my-channels.csv
```

| It says | Do this, and only this |
|---|---|
| THE MESSAGE | other first line, same people, ten new messages. That costs two hours |
| THE STEP TO A TALK | offer two times, or ask one question they can answer in a line |
| THE PRICE OR THE PRODUCT | read the talks at the point where the price came. The same words three times is the answer |
| THE CHANNEL | take the hours to the next channel in the list |
| TOO EARLY | go on. Changing now teaches you nothing |

The guess of the maker fades as your counts grow: ten tries move it a little, a hundred nearly all the way. After you change
the words, start a new count.
