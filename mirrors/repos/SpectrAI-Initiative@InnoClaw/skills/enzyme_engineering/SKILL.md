---
name: enzyme_engineering
description: "Enzyme Active Site Engineering - Engineer enzyme: identify active site residues, predict pocket, analyze binding site, and predict mutations. Use this skill for enzymology tasks involving predict functional residue run fpocket get binding site by id pred mutant sequence. Combines 4 tools from 3 SCP server(s)."
---

# Enzyme Active Site Engineering

**Discipline**: Enzymology | **Tools Used**: 4 | **Servers**: 3

## Description

Engineer enzyme: identify active site residues, predict pocket, analyze binding site, and predict mutations.

## Tools Used

- **`predict_functional_residue`** from `server-1` (sse) - `SCP 1/VenusFactory`
- **`run_fpocket`** from `server-3` (streamable-http) - `SCP 3/DrugSDA-Model`
- **`get_binding_site_by_id`** from `chembl-server` (streamable-http) - `SCP 4/Origene-ChEMBL`
- **`pred_mutant_sequence`** from `server-3` (streamable-http) - `SCP 3/DrugSDA-Model`

## Workflow

1. Identify active site residues
2. Predict catalytic pocket
3. Get binding site info from ChEMBL
4. Predict improved mutant sequences

## Test Case

### Input
```json
{
    "sequence": "MKTIIALSYIFCLVFA"
}
```

### Expected Steps
1. Identify active site residues
2. Predict catalytic pocket
3. Get binding site info from ChEMBL
4. Predict improved mutant sequences

## Usage Example

```python
import asyncio
import os
import json
from contextlib import AsyncExitStack
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client
from mcp.client.sse import sse_client

SERVERS = {
    "server-1": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/1/VenusFactory",
    "server-3": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/3/DrugSDA-Model",
    "chembl-server": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/4/Origene-ChEMBL"
}

async def connect(url, stack):
    transport = streamablehttp_client(url=url, headers={"Authorization": "Bearer " + (os.environ.get("INNOSCALE_RELAY_API_KEY") or os.environ["INNOSCALE_RELAY_KEY"])})
    read, write, _ = await stack.enter_async_context(transport)
    ctx = ClientSession(read, write)
    session = await stack.enter_async_context(ctx)
    await session.initialize()
    return session

def parse(result):
    try:
        if hasattr(result, 'content') and result.content:
            c = result.content[0]
            if hasattr(c, 'text'):
                try: return json.loads(c.text)
                except: return c.text
        return str(result)
    except: return str(result)

async def main():
    async with AsyncExitStack() as stack:
        # Connect to required servers
        sessions = {}
        sessions["server-1"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/1/VenusFactory", stack)
        sessions["server-3"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/3/DrugSDA-Model", stack)
        sessions["chembl-server"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/4/Origene-ChEMBL", stack)

        # Execute workflow steps
        # Step 1: Identify active site residues
        result_1 = await sessions["server-1"].call_tool("predict_functional_residue", arguments={})
        data_1 = parse(result_1)
        print(f"Step 1 result: {json.dumps(data_1, indent=2, ensure_ascii=False)[:500]}")

        # Step 2: Predict catalytic pocket
        result_2 = await sessions["server-3"].call_tool("run_fpocket", arguments={})
        data_2 = parse(result_2)
        print(f"Step 2 result: {json.dumps(data_2, indent=2, ensure_ascii=False)[:500]}")

        # Step 3: Get binding site info from ChEMBL
        result_3 = await sessions["chembl-server"].call_tool("get_binding_site_by_id", arguments={})
        data_3 = parse(result_3)
        print(f"Step 3 result: {json.dumps(data_3, indent=2, ensure_ascii=False)[:500]}")

        # Step 4: Predict improved mutant sequences
        result_4 = await sessions["server-3"].call_tool("pred_mutant_sequence", arguments={})
        data_4 = parse(result_4)
        print(f"Step 4 result: {json.dumps(data_4, indent=2, ensure_ascii=False)[:500]}")

        # Cleanup
        print("Workflow complete!")

if __name__ == "__main__":
    asyncio.run(main())
```
