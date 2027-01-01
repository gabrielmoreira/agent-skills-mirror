# Start with a small budget

For one person with a few hundred a month. Do it in this order. Settings and names were read on 31 December 2026 on the
linked help pages: check them on the day, Google moves things.

## 1. Four numbers, then the sum

| Number | Where it comes from |
|---|---|
| Money a month | yours, and you can lose all of it |
| Cost of a click | Google Ads, Keyword Planner: "Top of page bid (low range)" and "(high range)", the 20th and 80th percentile of what advertisers paid ([source](https://support.google.com/google-ads/answer/3022575)) |
| What a customer leaves you | price minus your own cost. For a subscription: a month's margin times the months people stay. No history yet: count 3 months (rule of thumb) |
| Leads that buy, in 100 | your last 20 leads. No history yet: 10 for a service, 100 when the sale is on the page (rule of thumb) |

Run `scripts/budget_fit.py`. It gives the break-even rate of the page, the stop amount and how many ads the money can
judge. "DO NOT START" is a good result: it saved the budget.

## 2. One campaign, one page

- Search only. One ad group per thing the sum allows. One landing page that repeats the words of the ad.
- 5 to 10 keywords (rule of thumb) in "phrase" or [exact] match, all from people who want to buy now: "X for Y", "X price", "hire X".
- Three searches you type yourself first. If the results are job ads, wiki pages or big brands only, pick another phrase.

## 3. Settings that spend money without you

| Setting | What it does | Set it to |
|---|---|---|
| Locations | The default also reaches people who only show interest in your area ([source](https://support.google.com/google-ads/answer/1722038)) | "Presence", if you serve one area |
| Search partners | Google itself says these clicks "may not always reflect highly targeted traffic" ([source](https://support.google.com/google-ads/answer/1722047)) | off |
| Display Expansion | Search money also buys banner space ([source](https://support.google.com/google-ads/answer/7193800)) | off |
| Bid cap | Maximize clicks without a maximum pays what it takes ([source](https://support.google.com/google-ads/answer/6268626)) | the cap from `budget_fit.py` |
| Auto-apply | Recommendations you opted in to are applied for you ([source](https://support.google.com/google-ads/answer/10279006)) | nothing ticked |

## 4. Negative keywords on day one

A negative does not match close variants: `flowers` as a negative still lets `flower` through
([source](https://support.google.com/google-ads/answer/2453972)). So write singular and plural.

```text
job, jobs, career, careers, salary, salaries, hiring, internship, internships
free, template, templates, course, courses, tutorial, tutorials, certification
login, log in, support, phone number, reddit, youtube, wikipedia, meaning, definition
```

Take out any word your buyers use. If you offer a free trial, `free` stays in play.

## 5. The first four weeks

| When | Look at | Do |
|---|---|---|
| Day 1 | Send one test lead yourself | No lead arrives in your inbox: pause until it does |
| Days 2 to 7 | Search terms, every two days | Add negatives. Change nothing else |
| At the stop amount | Leads, not clicks | None: stop. Fix the page or the offer before new money |
| Every week | Leads against the stop table | At or under the line: stop. Over it: go on |
| Day 28 | Leads that became customers | Put the real numbers into `budget_fit.py` |

More money only after a customer has come in and the real cost of a lead is under the most it may cost.
