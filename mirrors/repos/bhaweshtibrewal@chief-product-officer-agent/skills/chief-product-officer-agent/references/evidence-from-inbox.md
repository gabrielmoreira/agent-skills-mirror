# Who really asked: from your inbox to a list

A founder remembers the loudest person. The inbox remembers everybody. This step takes about 20 minutes for 50 messages.

## 1. Put the words in one folder

Support mails, call notes, chat exports and cancellation reasons as text files in a folder `inbox/`. Ten messages are enough to
start. Leave out anything that is not about the product. The folder stays on the machine: do not commit it.

## 2. One row per quote, in `evidence.csv`

| Column | What goes in | Watch out |
|---|---|---|
| `idea` | The need in a few words, the same words each time | Name the need ("import a client list"), not their solution ("a CSV button") |
| `account` | The company, not the person | Two people of one company are one account |
| `date` | 2026-03-09 | |
| `quote` | Their words, copied | Never tidy a quote. `...` may leave words out |
| `file` | The file it stands in | |
| `kind` | `tried`, `left`, `wish`, `led` or `own` | "Would you use X?" and "sure" is `led`, however happy it sounds |
| `blocks` | `payment`, `sale`, `use` or `nothing` | What it stopped that day, not what it might stop |
| `days`, `by_hand` | Once per idea: your guess and yes or no | Mark a guess of the agent as a guess when you show the table |

## 3. Tell the kinds apart

| They wrote | Kind | Why |
|---|---|---|
| "I typed twelve in and gave up" | `tried` | They spent time on it |
| "We cannot start before X" | `tried`, blocks a sale | From the person who pays. From anybody else it blocks use |
| "I went back to my old tool because of X" | `left` | The most honest sentence in the inbox |
| "X would be so nice" | `wish` | Costs nothing to say. Counts when they say it again on another day |
| "Sure, sounds useful" after your question | `led` | They answered you, they did not ask |
| "Your rival has X" | `own` | Ask what they could not do without it. The answer is the row |
| "I do it in a spreadsheet and paste it in" | `tried` | A way round is a request that nobody sends |

Read the messages a second time for the last kind only. People stop asking and work round it.

## 4. Let the script count

```text
python3 scripts/demand.py evidence.csv --inbox inbox --accounts accounts.csv --out ideas.csv
python3 scripts/next_build.py ideas.csv --days 5
```

`demand.py` looks for every quote in the file it is said to come from. A quote that is not there is not counted and is named. That
catches an agent that made a sentence up and a person who remembers one. It then counts accounts and not messages, sets
wishes and led answers aside and adds up what the waiting accounts pay each month. `accounts.csv` has `account`, `plan` and
`monthly`: copy it from your payment page as a plain sum for one month, such as 1200 or 1,200.50. A yearly sum or 1.200 is named
and not counted. Without it every account that asks counts as a trial.

Exit code 1 means some rows were not counted. Fix or drop them, never reword a quote until it matches something else. For a quote
that is not found the script prints the closest real sentence. An idea with no other quote goes on as `unchecked` and
`next_build.py` says CHECK QUOTE: copy the line again, or delete the row when nobody said it. It is not a no.

**It does not see** whether that account really said the quote, two spellings of one account, irony and the people who left
without a word. For those send one line: "You stopped using it on <date>. What were you trying to do that day?"

## 5. What to show the founder

Three lines, then the table: the loudest idea and how many accounts it really is, the idea with the most accounts and one quote,
the idea that already cost a customer. A filled run stands in `worked-example.md`.
