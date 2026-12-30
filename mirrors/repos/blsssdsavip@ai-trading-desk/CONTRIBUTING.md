# Contributing

Thanks for helping. One entry per PR is easiest to review.

## Add a tool

1. Add one object to `data/tools.json`. The fields are in `data/schema/tools.schema.json`.
2. It must be open source and not archived. A quiet repo is fine: the list shows its last push date. Put the real star count from the GitHub API and today's date in `checked`.
3. `what` says what it does for a trader in one sentence. `why` says what makes it worth it, concretely. No hype words, no profit claims, no long dashes.
4. Run `python scripts/build.py` and `python -m pytest -q`. Commit the generated pages too.

## Add a Grok Bot

[Open an issue in blsssdsavip/grok-trading-bots](https://github.com/blsssdsavip/grok-trading-bots/issues/new) with the bot's x.ai link. The dataset is built from the checked list, so we add it there and this repo picks it up.

## Report a dead link, a scam or a change

[Open an issue](https://github.com/blsssdsavip/ai-trading-desk/issues/new/choose). If a tool died or turned bad, we move it to the [graveyard](graveyard.md) with the reason.

## We will not merge

Volume bots, sniper binaries, anything that asks for a seed phrase, paid signal groups, referral spam, and any text that promises returns.
