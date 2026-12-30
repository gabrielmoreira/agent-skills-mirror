# <img src="../assets/icons/ui/lab.svg" width="28" height="28" align="top" alt=""> Examples

| File | What it is |
|---|---|
| [risk_calc.py](risk_calc.py) | Position size from your stop, margin, rough liquidation price, stop-before-liquidation check. Tested in `tests/test_risk_calc.py`. |
| [claude-desktop-config.json](claude-desktop-config.json) | Three keyless market-data MCP servers for Claude Desktop |
| [claude-code-mcp.sh](claude-code-mcp.sh) | The same three for Claude Code, one command each |
| [codex-config.toml](codex-config.toml) | The same three for Codex |
| [gemini-settings.json](gemini-settings.json) | The same three for Gemini CLI (`~/.gemini/settings.json`) |

The servers: [DexPaprika](../tools/dexpaprika-mcp.md) (DEX prices and pools on 35 chains), [web3-research-mcp](../tools/web3-research-mcp.md) (token due diligence), [TradingMCP](../tools/tradingmcp.md) (quotes, technicals, backtests). None needs an API key to start. `npx` needs Node.js, `uvx` needs [uv](https://docs.astral.sh/uv/).

```bash
python examples/risk_calc.py --account 1000 --risk 1 --entry 100000 --stop 98500 --leverage 5 --max-leverage 40
```

```text
side            long
position size   $666.67
margin needed   $133.33 at 5x
loss at stop    $10.00 (plus fees and slippage)
liquidation     ~81,250.00
stop vs liq     OK, stop is hit first
```

[<img src="../assets/icons/ui/home.svg" width="20" height="20" align="top" alt=""> Home](../README.md)
