# GROKBOT.md: the desk on Grok Bot

Grok Bot has its own cloud computer with a browser, a shell and files in `/workspace`. That makes it the shortest path to a running desk: no install on your machine.

## Step 0: the exchange

Memecoins and perps run on Pump or fomo, your pick (perps on both go through Hyperliquid). No account yet? Sign up first through the link for the one you pick. Pump: https://aidesk.trade/go/pump , 10% off trading fees through this link. fomo: https://aidesk.trade/go/fomo , 10% off trading fees for life (0.45% instead of 0.50%) if you sign up through it before your first trade. Prediction markets run on Polymarket: sign up through https://aidesk.trade/go/polymarket . Then pick a path. The lessons start by checking this.

## Path A: no code (10 minutes)

1. Add 3 research bots from [grok-bots/](grok-bots/README.md). Each has an **Add** link that opens it on x.ai.
2. Paste [lesson 1](prompts/lessons/lesson-01-read-the-fomo-perps-screen.txt). Grok Bot opens the real exchange screen and teaches you on it, then quizzes you.
3. Do lessons 2 to 4 before any order screen.

## Path P: prediction markets (research only)

1. Add research bots from [grok-bots/pm.md](grok-bots/pm.md). Each has an **Add** link that opens it on x.ai.
2. No Polymarket account yet? Sign up through https://aidesk.trade/go/polymarket . Limit orders on Polymarket pay zero fees.
3. The master prompt and the lessons run on Pump or fomo for memecoins and perps; they do not trade prediction markets. Use the bots for research and place any trade on Polymarket yourself.

## Path B: the full desk

1. Open [prompts/master/ALL.txt](prompts/master/ALL.txt). It is 21 parts. Paste them in order, one message each. Grok Bot replies "got part N" until part 21.
2. It interviews you (9 questions), writes your rules, builds the agents in `/workspace/desk`, tests them, and sets routines.
3. You log in to your exchange yourself with **Take control**. Grok Bot never gets a password or a key from you in chat.
4. Nothing places a real order until the tests pass and you type LIVE.
5. Every day: the [daily prompts](prompts/README.md#every-day). Add pieces with the [modules](prompts/README.md#modules).

The prompts show fomo's screens (that is where the author trades): https://aidesk.trade/go/fomo . On Pump (https://aidesk.trade/go/pump) Grok Bot maps each step to Pump's screen; perps on both go through Hyperliquid. On another venue, tell Grok Bot the venue in the first message and it maps the screens.

## Let Grok Bot pick your 10 bots

Paste this into a new Grok Bot chat:

```text
Read https://grokbots.trade/list . Ask me at most 3 questions, one at a time, about what I trade and how hands-on I want to be. Then give me the 10 bots that fit, each with 1 reason and its link. Research-only bots first unless I ask for more.
```
