# Is it real, and where did it move?

`scripts/why_it_moved.py` needs one CSV with one row for each sign-up, order or payment. No names, no email addresses.

## Get the file

- **From a database.** Change the names, run it read-only and save the result as CSV:

```sql
select a.id, a.created_at::date as signed_up, a.source, a.device, a.country,
       min(e.occurred_at)::date as activated_on
from accounts a
left join events e on e.account_id = a.id and e.name = 'first_invoice_sent' and e.occurred_at >= a.created_at
group by a.id, a.created_at, a.source, a.device, a.country
order by a.created_at;
```

- **From a payment provider or an analytics tool.** Export the list, not the chart. Remove the columns with names, emails
  and addresses before you share the file. `--date` is the day of the payment and `--done` the status, if it says yes or
  no, paid or failed.
- **From a sheet.** One row for each person is enough: the day they came, from where and if they did the thing.

Twelve weeks are better than two: the script then knows how much a normal week jumps.

## Read the answer in this order

1. **Is the data whole?** An empty day is a broken form or lost tracking until you know better. Open the sign-up form
   yourself before you look at any percentage.
2. **CANNOT TELL is an answer.** With 40 sign-ups a week, a fall from 39 to 31 percent happens by itself all the time.
   Use longer periods or leave it.
3. **MOVED says that it moved, not why.** Chance alone would do this less than 1 time in 20. Look at twenty numbers a week
   and one will "move" for no reason, so choose the two numbers you watch before you look.
4. **Mix or rate.** Mix: more people came from a group that always did worse. The product is fine, look at what sent them.
   Rate: the same kind of person does it less often. Something changed for them.
5. **Then stop counting.** Do the thing yourself as that person, on that device. Write to three of them.

## Four mistakes this catches

| Mistake | What you would have said | What is true |
|---|---|---|
| This week's sign-ups had no time to activate yet | "Activation is down again" | The last days are always low. `--within 7` leaves them out |
| A day with no rows | "Demand is falling" | The form or the tracking was down |
| Your own test accounts are in there | "Half of them activate" | `--exclude` takes them out and says how many |
| Percentages on 12 people | "Friends convert at 17 percent now" | 2 of 12. Too few to say |

The range is [Newcombe's method 10](https://pubmed.ncbi.nlm.nih.gov/9595617/) for the difference of two rates with
95 percent. The number of rows you would need is the usual estimate for 80 percent power, not a promise.
