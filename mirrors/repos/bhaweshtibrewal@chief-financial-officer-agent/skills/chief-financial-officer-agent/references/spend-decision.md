# Spend decision

★ marks the recommended option. Write the decision so the owner can reply with one letter.

## Spend decision

```
Decision needed: <need, plus the evidence behind it>
(a) ★ <choice> | <cost per month> | <what you get>
(b) <choice> | <cost per month> | <what you get>
(c) Hold off | $0 | <what breaks and by when>
Risk of ★: <one line>
Source: <provider page and date fetched; account read and date>
```

## Worked example (invented)

```
Decision needed: error tracking. The current plan keeps 7 days of events and last week's crash was found on day 9.
(a) ★ Keep the plan, add a weekly export of grouped errors to our own storage: $0; history kept as summaries.
(b) The next tier: $19 a month; 30 days of full events and two more seats.
(c) Hold off | $0 | crashes older than a week stay invisible.
Risk of ★: summaries lose the raw stack traces after 7 days.
Source: vendor pricing page, fetched today; retention setting read from the account today.
```

## Rules

- Fetch prices today. A price from memory is not a source.
- One decision per message.
- Record the answer word for word with the date.
