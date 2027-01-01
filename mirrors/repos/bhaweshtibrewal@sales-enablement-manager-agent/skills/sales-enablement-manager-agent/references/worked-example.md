# Worked example (invented)

## Part 1: a founder alone, five chats

Mira sets up tills for small shops, 300 a time. She thinks people leave because of the price. She exports her last five chats
(`scripts/sample-chats/`) and runs:

```text
$ python3 scripts/count_questions.py --me Mira scripts/sample-chats/*.txt
5 chats read, one customer each

reply  question                           chats  no answer  silent after  usual wait
    1  What does it cost?                     4          0             2         3 h
    3  Send me details                        1          0             1      28 min
    6  Is my data safe?                       1          1             0           -
    9  How long does it take?                 1          0             0      26 min
   14  Can you also do ...?                   1          0             0      20 min
```

Four people asked the price and all four heard 300. The two who went silent got the number and nothing else, one of them
after 15 hours. The two who stayed got the number with a next step: a free look on Thursday, or the job already set for Monday.
So it is not the price. And the question about data in chat 2 has no answer at all.

Five chats are a first look, not a pattern. She fills reply 1 and answers chat 2 today:

> Hello, it is 300 for the setup, the training and one visit a month later. The one thing I need to know so that it is not too
> much for you: how many tills do you have?

## Part 2: a team, one account meeting

An invented company sells fleet maintenance software. A field rep meets a mid-sized delivery firm in six days. The
owner set the window to 10 days after the meeting. Every number below is invented.

**Rep context.** Three reps say buyers always ask about downtime during setup and who owns the data. One rep's
follow-up email is used as the style source, word for word.

**Plan plus one sample.** Five pieces planned. The sample (the account summary) is approved first.

**Preparation map.** Six rows in order of work. The reps drop one row (a product brochure: "nobody reads it") so it is
removed. The buying-role pieces for the finance head and the workshop manager come from the Account Executive Agent.

**Meeting-day kit.** The kit names four attendees by role. Under "what may go on which medium": customer names aloud
only, no prices in chat, the leave-behind by email after the meeting.

**Name check.** `name_guard.py` flags one customer name in the leave-behind. That customer has no written consent, so
the proof becomes an unnamed story.

**After.** The follow-up goes out the same day after the rep approves it. Two open questions are answered inside the
window. The account returns to the Account Executive Agent.
