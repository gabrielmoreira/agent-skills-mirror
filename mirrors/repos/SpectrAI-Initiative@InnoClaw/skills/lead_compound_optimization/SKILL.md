---
name: lead_compound_optimization
description: "Lead Compound Optimization - Optimize a lead compound: validate SMILES, compute drug-likeness, predict ADMET properties, and check ChEMBL bioactivity. Use this skill for medicinal chemistry tasks involving is valid smiles calculate mol drug chemistry pred molecule admet search activity. Combines 4 tools from 3 SCP server(s)."
---

# Lead Compound Optimization

**Discipline**: Medicinal Chemistry | **Tools Used**: 4 | **Servers**: 3

## Description

Optimize a lead compound: validate SMILES, compute drug-likeness, predict ADMET properties, and check ChEMBL bioactivity.

## Tools Used

- **`is_valid_smiles`** from `server-2` (streamable-http) - `SCP 2/DrugSDA-Tool`
- **`calculate_mol_drug_chemistry`** from `server-2` (streamable-http) - `SCP 2/DrugSDA-Tool`
- **`pred_molecule_admet`** from `server-3` (streamable-http) - `SCP 3/DrugSDA-Model`
- **`search_activity`** from `chembl-server` (streamable-http) - `SCP 4/Origene-ChEMBL`

## Workflow

1. Validate SMILES
2. Calculate drug-likeness metrics
3. Predict ADMET
4. Search ChEMBL bioactivity

## Test Case

### Input
```json
{
    "smiles": "CC(=O)Oc1ccccc1C(=O)O"
}
```

### Expected Steps
1. Validate SMILES
2. Calculate drug-likeness metrics
3. Predict ADMET
4. Search ChEMBL bioactivity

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
    "server-2": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/2/DrugSDA-Tool",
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
        sessions["server-2"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/2/DrugSDA-Tool", stack)
        sessions["server-3"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/3/DrugSDA-Model", stack)
        sessions["chembl-server"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/4/Origene-ChEMBL", stack)

        # Execute workflow steps
        # Step 1: Validate SMILES
        result_1 = await sessions["server-2"].call_tool("is_valid_smiles", arguments={})
        data_1 = parse(result_1)
        print(f"Step 1 result: {json.dumps(data_1, indent=2, ensure_ascii=False)[:500]}")

        # Step 2: Calculate drug-likeness metrics
        result_2 = await sessions["server-2"].call_tool("calculate_mol_drug_chemistry", arguments={})
        data_2 = parse(result_2)
        print(f"Step 2 result: {json.dumps(data_2, indent=2, ensure_ascii=False)[:500]}")

        # Step 3: Predict ADMET
        result_3 = await sessions["server-3"].call_tool("pred_molecule_admet", arguments={})
        data_3 = parse(result_3)
        print(f"Step 3 result: {json.dumps(data_3, indent=2, ensure_ascii=False)[:500]}")

        # Step 4: Search ChEMBL bioactivity
        result_4 = await sessions["chembl-server"].call_tool("search_activity", arguments={})
        data_4 = parse(result_4)
        print(f"Step 4 result: {json.dumps(data_4, indent=2, ensure_ascii=False)[:500]}")

        # Cleanup
        print("Workflow complete!")

if __name__ == "__main__":
    asyncio.run(main())
```
