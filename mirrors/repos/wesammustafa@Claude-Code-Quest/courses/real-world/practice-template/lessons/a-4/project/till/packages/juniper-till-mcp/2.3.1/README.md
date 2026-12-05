# juniper-till-mcp 2.3.1

The Juniper till's connector for assistants: an MCP server on stdio.

## Tools

- `get_stock`: the live count of one item, or of every item. It changes nothing.
- `get_sales`: a day's sales. It changes nothing.
- `issue_refund`: refunds a sale. **It changes the till.** No option hides it.

## Running it

It reads the till's key from `TILL_API_KEY`. In this practice copy the till is `till/records.json`: any key works, refunds are written to `till/refunds.json`, and nothing is sent anywhere. Run it with the practice till's launcher, which plays the part of a package runner:

```
node till/run.mjs juniper-till-mcp@2.3.1
```
