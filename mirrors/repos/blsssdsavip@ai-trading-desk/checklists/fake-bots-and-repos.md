# <img src="../assets/icons/ui/mask.svg" width="28" height="28" align="top" alt=""> Fake bots and repos

GitHub search for "pump fun bot" or "polymarket bot" is mostly bait. These are the patterns we saw while building the [graveyard](../graveyard.md).

## Repos

- [ ] **Stars vs forks.** 100+ stars, 0 forks and a repo created this week means the stars were bought. Real projects get forked.
- [ ] **Account age.** A brand new account, or an account from 2016 with nothing in it until last month.
- [ ] **The name is a keyword list.** "pump-fun-volume-bump-sniper-bot-2026" is written for search engines, not users.
- [ ] **Ships a binary.** A `.exe` or a zipped "release" for a trading bot is the classic drainer delivery. Open source means you build it.
- [ ] **Asks for a private key in a config file** with no word about a separate hot wallet. Never use your main wallet with any bot.
- [ ] **"Volume booster" or "bump bot".** That is wash trading. It exists to fake activity so others buy.
- [ ] **Last push.** Exchanges change their APIs. A wrapper not touched in 6 months is likely broken.

## Grok Bots and other chat bots

- [ ] **Check the mode.** Our [Grok Bots](../grok-bots/README.md) list labels each bot: research, practice, you approve, or trades on its own. Start with research.
- [ ] **A bot never needs your seed phrase.** If one asks, report it.
- [ ] **Same name, different author.** Bots get cloned. Use the **Add** link from a source you trust.

## Skills and MCP servers

A skill or MCP server runs with the same access as your agent. If your agent can see an exchange key, so can the skill.

- [ ] Read `SKILL.md` and every script it calls before you install it.
- [ ] Scan what you already have with [snyk/agent-scan](../tools/agent-scan.md) or [NVIDIA SkillSpector](../tools/skillspector.md).
- [ ] Keep keys in a separate signer or proxy, like [Steward](../tools/steward.md), so the agent never holds the raw key.

[← Checklists](README.md) · [<img src="../assets/icons/ui/home.svg" width="20" height="20" align="top" alt=""> Home](../README.md)
