# <img src="../assets/icons/ui/brakes.svg" width="28" height="28" align="top" alt=""> Risk rules

Write your numbers in the brackets before the first order. Your agent reads this file as `DESK_RULES.md` and may only make a rule **tighter** without asking you. These are the rules, not anyone's numbers: pick your own.

## Per trade

- Risk per trade: **[1]% of perps cash**. That is the loss if the stop fills at its price.
- Every order has a stop **when it is placed**, not after.
- Size comes from the stop, not from a feeling: `size = account x risk% / stop distance`. Run `python examples/risk_calc.py` to see it in dollars.
- Leverage: **[3]x max**. The venue max is a ceiling, not a target. At 40x a 1.25% move ends the position on BTC.
- The stop must sit well before liquidation. `risk_calc.py` checks it.

## Per day and week

- Daily loss limit: **[3]% of perps cash**. Hit it and the desk stops opening trades until tomorrow.
- Max open positions: **[3]**. Max in one coin: **[1]**.
- Losing streak: after **[4]** losses in a row, halve the size for the next 10 trades.
- Weekly review: at most **[3]** rule changes a week, each with the numbers behind it.

## Memecoins

- Max per coin: **[0.5]% of the account**. Memecoins can go to zero in minutes.
- Every buy passes the [rug and scam checklist](rug-and-scam.md) first.
- Take part of the profit on the way up. Decide the levels before the buy.

## Never

- Move a stop further away.
- Add to a loser.
- Trade during the 15 minutes around big US data (CPI, jobs, FOMC) unless the strategy is built for it.
- Give an agent a key with withdrawal rights.
- Turn a rule off "just for this trade".

## Kill switch

Three words your agent must obey from any chat:

- `stop`: no new trades, open positions keep their stops.
- `flat`: close everything now.
- `kill`: flat, then switch every routine off.

The [stop, flat or kill prompt](../prompts/daily/stop-flat-or-kill.txt) wires this up on Grok Bot.

[← Checklists](README.md) · [<img src="../assets/icons/ui/home.svg" width="20" height="20" align="top" alt=""> Home](../README.md)
