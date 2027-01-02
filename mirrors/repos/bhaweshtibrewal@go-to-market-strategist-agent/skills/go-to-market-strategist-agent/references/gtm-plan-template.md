# 30/60/90 GTM plan

One page. The channels and stop lines come from `scripts/first_customers.py`. Working alone, leave out "reviewed by" and "Pilots".

```
GTM plan: <product> | starts <date> | owner <role> | reviewed by <role>

Days 1 to 30: learn
  ICP card: <link>, confidence <level>
  Segments to test: <segment 1>, <segment 2> (cards linked)
  Channels: <two channels allowed now, rules quoted>
  Experiments: EXP-01 <one line>, stop rule <accounts or days>
  Exit check at day 30: <which counts decide what happens next>

Days 31 to 60: focus
  Keep: <the segment and channel that met their thresholds>
  Drop: <what missed, with the counts>
  Pilots: <n> pilots with <segment>, design linked
  Experiments: EXP-02 <one line>

Days 61 to 90: repeat
  Double down: <the one motion that worked, with counts>
  New channel to test: <one, rules quoted>
  Hand-offs: launch-day plan to the launch planner, messaging brief to product marketing

Unverified: <list of [DATA_NEEDED] items and who is finding them>
```

## Rules

- Never more than two segments and two channels in the first 30 days. A small team cannot run more well.
- Each phase ends with an exit check written in advance.
- Every number in the plan is sourced or marked `[DATA_NEEDED]`.
