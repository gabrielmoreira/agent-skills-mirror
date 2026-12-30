# <img src="../assets/icons/ui/prompts.svg" width="28" height="28" align="top" alt=""> Desk prompts

44 prompts by [@savipww](https://x.com/savipww), 148k characters in all. They were written for Grok Bot on its cloud computer and they work with any agent that has a browser and a shell (Claude Code, Codex, Gemini CLI): swap "Grok Bot" for your agent.

> [!TIP]
> Paste the 21 master parts in order. The agent waits for part 21, then interviews you and builds from your answers. Copy the rules, not anyone else's numbers.

All 21 parts in one file: [`prompts/master/ALL.txt`](master/ALL.txt)

## Master prompt (21 parts)

Builds the whole desk: interview, rules, agents, tests, routines.

| Prompt | What it does | Size |
|---|---|--:|
| [Master prompt, part 1 of 21](../prompts/master/part-01.txt) | Your answers pick everything: your exchange (Pump or fomo), beginner, trader or pro path, signals, semi-auto or auto, perps, memes or both, a preset or your own strategy, and where it messages you (its chat, Slack, Telegram or Discord). Change any of it later with 1 command. | 7,636 |
| [Master prompt, part 2 of 21](../prompts/master/part-02.txt) | The interview: the questions it asks you, and what it builds from your answers. | 6,724 |
| [Master prompt, part 3 of 21](../prompts/master/part-03.txt) | Strategy builder: turns your own strategy into rules, or changes a preset later. | 5,836 |
| [Master prompt, part 4 of 21](../prompts/master/part-04.txt) | Channels: where the desk messages you (its chat, Slack, Telegram or Discord). | 5,041 |
| [Master prompt, part 5 of 21](../prompts/master/part-05.txt) | Your browser and your login, perps unlocked, custom rules and autonomy levels. | 6,659 |
| [Master prompt, part 6 of 21](../prompts/master/part-06.txt) | Stack, files, links, the data model and a first smoke test. | 5,640 |
| [Master prompt, part 7 of 21](../prompts/master/part-07.txt) | Market data and indicators, closed candles only. | 4,830 |
| [Master prompt, part 8 of 21](../prompts/master/part-08.txt) | Risk rules, part 1: every number is a setting and lives in code. | 5,568 |
| [Master prompt, part 9 of 21](../prompts/master/part-09.txt) | Risk rules, part 2, the paper model and the sizer that sizes from the stop. | 6,801 |
| [Master prompt, part 10 of 21](../prompts/master/part-10.txt) | The guard that owns every open position, and the chief that talks to you and never trades. | 4,105 |
| [Master prompt, part 11 of 21](../prompts/master/part-11.txt) | The agents, one job each, starting with the news agent. | 4,673 |
| [Master prompt, part 12 of 21](../prompts/master/part-12.txt) | Trend pullbacks and range fades, and why the two never run together. | 3,500 |
| [Master prompt, part 13 of 21](../prompts/master/part-13.txt) | Funding watcher, flush reversals, memes switch, presets and signals mode. | 4,204 |
| [Master prompt, part 14 of 21](../prompts/master/part-14.txt) | Executor and browser lane: how an order is placed and checked after the click. | 3,458 |
| [Master prompt, part 15 of 21](../prompts/master/part-15.txt) | Web lessons for perps, part 1: the screens and buttons (fomo shown, mapped to Pump on Pump). | 6,181 |
| [Master prompt, part 16 of 21](../prompts/master/part-16.txt) | Web lessons for perps, part 2 (fomo shown, mapped to Pump on Pump), and what to do when a page goes wrong. | 4,637 |
| [Master prompt, part 17 of 21](../prompts/master/part-17.txt) | Memes: scanner, auditor and dip entry, sharing the guard and executor. | 6,126 |
| [Master prompt, part 18 of 21](../prompts/master/part-18.txt) | Web lessons for memecoins (fomo shown, mapped to Pump on Pump). | 4,854 |
| [Master prompt, part 19 of 21](../prompts/master/part-19.txt) | The journal that notes every trade, and recovery for every incident. | 4,981 |
| [Master prompt, part 20 of 21](../prompts/master/part-20.txt) | Paper first, then your mode: acceptance tests and what you see before going live. | 4,743 |
| [Master prompt, part 21 of 21](../prompts/master/part-21.txt) | Routines, the morning report, the weekly review and the commands. | 4,937 |

## Lessons

Each opens the real exchange screen and teaches one thing, then quizzes you.

| Prompt | What it does | Size |
|---|---|--:|
| [Read the perps screen](../prompts/lessons/lesson-01-read-the-fomo-perps-screen.txt) | Every screen on the perps page (fomo shown, Pump mapped), what each number means, then 4 questions. | 2,640 |
| [Leverage, margin, liquidation](../prompts/lessons/lesson-02-leverage-margin-liquidation.txt) | Size vs margin, where liquidation sits at today's price, why the page max is not a target. | 2,447 |
| [Stop first, size second (and the TP/SL trap)](../prompts/lessons/lesson-03-stop-first-size-second-and-the-tp-sl-trap.txt) | Where the stop goes, how size follows it, and the TP/SL fields that are % of margin, not price. | 2,868 |
| [Funding, fees, slippage](../prompts/lessons/lesson-04-funding-fees-slippage.txt) | Hourly funding, fees on the full size, slippage, on today's numbers. | 2,047 |
| [How the agents decide (live)](../prompts/lessons/lesson-05-how-the-agents-decide-live.txt) | What each agent would do on BTC right now, and why. | 1,650 |
| [A memecoin page and its safety checks](../prompts/lessons/lesson-06-a-memecoin-page-and-its-safety-checks.txt) | A memecoin page on Pump or fomo and the safety checks, on a coin from today. | 1,432 |
| [Read your report, change a rule safely](../prompts/lessons/lesson-07-read-your-report-change-a-rule-safely.txt) | The morning report line by line, and how to change a rule without loosening risk. | 1,335 |
| [Your first trade by hand (signals mode)](../prompts/lessons/lesson-08-your-first-trade-by-hand-signals-mode.txt) | For signals mode: it talks you through 1 minimum-size trade, you click. | 1,596 |
| [Grade your own trades (journal)](../prompts/lessons/lesson-09-grade-your-own-trades-journal.txt) | Read the trade journal and grade your own trades, A to D. | 1,262 |

## Every day

Morning check, stop or kill, night review, weekly tune.

| Prompt | What it does | Size |
|---|---|--:|
| [Morning check](../prompts/daily/morning-check.txt) | The night in 10 lines, red trades first. | 929 |
| [Stop, flat or kill](../prompts/daily/stop-flat-or-kill.txt) | stop = no new trades, flat = close everything, kill = flat and switch it all off. | 879 |
| [Night review (why did it lose)](../prompts/daily/night-review-why-did-it-lose.txt) | Every loss gets a rule that would have blocked it, tested before it's added. | 1,098 |
| [Switch strategy](../prompts/daily/switch-strategy.txt) | The new strategy runs next to the old one for 3 days before it takes over. | 585 |
| [Go live or step back](../prompts/daily/go-live-or-step-back.txt) | Step back with 1 word. Going live needs the tests and your word. | 746 |
| [Weekly tune](../prompts/daily/weekly-tune.txt) | At most 3 changes a week, each with its numbers, you approve each. | 691 |

## Modules

Plug-ins for the desk: memecoin tracking, token safety, backtests, analysts, perps data, news, alerts.

| Prompt | What it does | Size |
|---|---|--:|
| [Menu](../prompts/modules/menu.txt) | Paste this first. It lists the shelves and installs nothing until you pick. | 3,068 |
| [Memecoin tracking (only with memes on)](../prompts/modules/module-1-memecoin-tracking.txt) | New pools, wallets and smart money for the meme agent. | 1,798 |
| [Token safety (only with memes on)](../prompts/modules/module-2-token-safety.txt) | Extra rug checks on every coin before a buy. | 1,414 |
| [Backtest and tear sheet](../prompts/modules/module-3-backtest-and-tear-sheet.txt) | Backtests and a tear sheet of your own journal. | 2,116 |
| [Analyst agents (need an llm key of mine and any data key its readme names, each](../prompts/modules/module-4-analyst-agents.txt) | LLM analyst teams that write a verdict next to the desk's own numbers. | 2,185 |
| [Perps data](../prompts/modules/module-5-perps-data.txt) | Funding, open interest and liquidations from the big venues. | 1,669 |
| [News and sentiment](../prompts/modules/module-6-news-and-sentiment.txt) | Cleaner headlines, real publish times, a mood number. | 1,297 |
| [Alerts and channels (if q6 wasn't enough)](../prompts/modules/module-7-alerts-and-channels.txt) | Alerts on any channel you use. | 1,550 |

---

**[<img src="../assets/icons/ui/home.svg" width="20" height="20" align="top" alt=""> Home](../README.md)** · **[<img src="../assets/icons/ui/grokbots.svg" width="20" height="20" align="top" alt=""> Grok Bots](../grok-bots/README.md)** · **[<img src="../assets/icons/ui/tools.svg" width="20" height="20" align="top" alt=""> Tools](../tools/README.md)** · **[<img src="../assets/icons/ui/prompts.svg" width="20" height="20" align="top" alt=""> Prompts](../prompts/README.md)** · **[<img src="../assets/icons/ui/checklists.svg" width="20" height="20" align="top" alt=""> Checklists](../checklists/README.md)** · **[<img src="../assets/icons/ui/levels.svg" width="20" height="20" align="top" alt=""> Levels](../levels/README.md)** · **[<img src="../assets/icons/ui/graveyard.svg" width="20" height="20" align="top" alt=""> Graveyard](../graveyard.md)**

[![Follow @savipww](https://img.shields.io/badge/Follow-@savipww-0a0a0a?style=for-the-badge&logo=x&logoColor=white)](https://x.com/intent/follow?screen_name=savipww) [![Trade on fomo](https://img.shields.io/badge/Trade_on-fomo-0a0a0a?style=for-the-badge)](https://fomo.family/r/savipww) [![Predict here](https://img.shields.io/badge/Predict_here-Polymarket-1652f0?style=for-the-badge)](https://polymarket.com/?via=savip) [![grokbots.trade](https://img.shields.io/badge/site-grokbots.trade-f3f3f1?style=for-the-badge&labelColor=0a0a0a)](https://grokbots.trade)
