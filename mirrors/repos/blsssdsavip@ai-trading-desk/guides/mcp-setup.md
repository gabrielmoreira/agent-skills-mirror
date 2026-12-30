# MCP setup, safely

An MCP server gives your agent new tools. A market-data server is harmless. A server that can place orders needs the same care as handing someone your exchange app.

## 1. Start read-only

Begin with the keyless data servers in [examples/](../examples/README.md): DEX prices, token research, technicals. Ask your agent "what tools do you have now?" and call each once.

## 2. Then one venue

Pick one exchange server from [MCP servers and CLIs](../tools/README.md#mcp-servers-and-clis), for example the official [Kraken CLI](../tools/kraken-cli.md) or [Alpaca MCP](../tools/alpaca-mcp-server.md). Use its practice or sandbox mode first if it has one.

## 3. Keys

- Create a key with **trade** permission only. Withdrawals off.
- Put it in an environment variable, never in the chat and never in a committed file.
- On venues that support it, lock the key to your IP.
- Better: keep the key in a signer the agent cannot read, like [Steward](../tools/steward.md).

## 4. Scan what you install

Skills and servers run with your agent's access. Scan them with [agent-scan](../tools/agent-scan.md) or [SkillSpector](../tools/skillspector.md), and read the [fake bots checklist](../checklists/fake-bots-and-repos.md).

[← Guides](README.md)
