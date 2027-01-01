# Worked example (invented)

## Six weeks with ten people

Mira runs a booking tool for dog groomers alone. She writes 22 names, invites 20 and gets 11 yes. Ten of them post at least
once. She logs the chat with codes for names (`examples/log.csv`, 54 posts).

```text
week  from        people  new  posts  yours  between members  no answer in 24 h
   1  04 Jan 27        6    6     13    31%                1                  0
   2  11 Jan 27        6    1      9    33%                0                  1
   3  18 Jan 27        4    0      7    43%                0                  1
   4  25 Jan 27        4    2      9    11%                3                  0
   5  01 Feb 27        5    1      8    12%                2                  0
   6  08 Feb 27        5    0      8    12%                3                  0
1 member(s) asked something, got no answer and have not posted since
still no answer: how do you count tips? (a member's post: answer it today)
Above the stop rule. Look at the week with the most answers between members and do that again.
```

What she reads:

- **Week 2 looked fine and was not.** Nine posts, six people, but no member answered another. Every thread ran through her.
- **"How do you count tips?"** was a member's question on a Friday. Nobody answered in 24 hours. That member has not written since.
- **Week 4 is the change.** She stopped asking opinions and started one swap a week ("show your booking text"). Her share fell
  from 43% to 11% and members answered each other three times.
- **Week 6:** five people, three answers between members. Above the stop rule. She goes on with swaps and answers the open
  question today, with an apology to that member.

If the group had stopped after day 17 (`examples/quiet.csv`), the same command ends with:

```text
STOP RULE MET: under 5 people besides you in each of the last two full weeks. Change the format once or close it.
```

## A larger community

A 12-person company that sells a shop analytics tool opens a free community for small online shop owners. Every
number below is invented.

### Week 1: setup

The host approves the charter. Platform: Discord. Roles: member, host, moderator. Onboarding screen shows the charter
first. AutoMod holds links from members under 7 days old for review.

### Weeks 1 to 4: routine

- Daily read: 6 applications on average, all reached the host's list. One doubled invite found and reported.
- Weekly question posted every Tuesday after host approval.
- Ship note for a new export feature: three lines, one link, in the product news channel only.

### Week 3: a tier 3 case

A member posts another member's home address. Tier 3: hidden at once, screenshot and link saved, host told in 20
minutes. The host removes the member. The note goes in the moderation log.

### Outside groups

Tracker rows: two forum groups and one social group for shop owners. Rules read and saved on 4 March. One allows
"share your work" posts on Fridays. A member who runs a shop posts her own story there in her own voice.

### Month-end health

Weekly active 41 of 120 members. Median first reply 52 minutes. Unanswered over 24 h: 1. Join funnel for the four weeks: 168
applications, 140 approved, 120 joined.
The host approves sharing the member count (120) in a public post. The other numbers stay internal.
