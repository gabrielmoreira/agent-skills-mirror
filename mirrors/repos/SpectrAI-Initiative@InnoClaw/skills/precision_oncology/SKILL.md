---
name: precision_oncology
description: "Precision Oncology Workflow - Precision oncology: tumor expression profiling, variant analysis, targeted therapy lookup, and clinical trials. Use this skill for precision oncology tasks involving get gene expression across cancers get vep hgvs get associated drugs by target name get clinical studies info by drug name pubmed search. Combines 5 tools from 5 SCP server(s)."
---

# Precision Oncology Workflow

**Discipline**: Precision Oncology | **Tools Used**: 5 | **Servers**: 5

## Description

Precision oncology: tumor expression profiling, variant analysis, targeted therapy lookup, and clinical trials.

## Tools Used

- **`get_gene_expression_across_cancers`** from `tcga-server` (streamable-http) - `SCP 11/Origene-TCGA`
- **`get_vep_hgvs`** from `ensembl-server` (streamable-http) - `SCP 12/Origene-Ensembl`
- **`get_associated_drugs_by_target_name`** from `opentargets-server` (streamable-http) - `SCP 15/Origene-OpenTargets`
- **`get_clinical_studies_info_by_drug_name`** from `fda-drug-server` (streamable-http) - `SCP 14/Origene-FDADrug`
- **`pubmed_search`** from `search-server` (streamable-http) - `SCP 7/Origene-Search`

## Workflow

1. Profile tumor gene expression
2. Analyze driver mutation
3. Find targeted therapies
4. Get clinical trial data
5. Search clinical evidence

## Test Case

### Input
```json
{
    "gene": "BRAF",
    "variant": "ENSP00000288602.7:p.Val600Glu",
    "drug": "vemurafenib"
}
```

### Expected Steps
1. Profile tumor gene expression
2. Analyze driver mutation
3. Find targeted therapies
4. Get clinical trial data
5. Search clinical evidence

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
    "tcga-server": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/11/Origene-TCGA",
    "ensembl-server": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/12/Origene-Ensembl",
    "opentargets-server": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/15/Origene-OpenTargets",
    "fda-drug-server": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/14/Origene-FDADrug",
    "search-server": os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/7/Origene-Search"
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
        sessions["tcga-server"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/11/Origene-TCGA", stack)
        sessions["ensembl-server"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/12/Origene-Ensembl", stack)
        sessions["opentargets-server"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/15/Origene-OpenTargets", stack)
        sessions["fda-drug-server"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/14/Origene-FDADrug", stack)
        sessions["search-server"] = await connect(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/7/Origene-Search", stack)

        # Execute workflow steps
        # Step 1: Profile tumor gene expression
        result_1 = await sessions["tcga-server"].call_tool("get_gene_expression_across_cancers", arguments={})
        data_1 = parse(result_1)
        print(f"Step 1 result: {json.dumps(data_1, indent=2, ensure_ascii=False)[:500]}")

        # Step 2: Analyze driver mutation
        result_2 = await sessions["ensembl-server"].call_tool("get_vep_hgvs", arguments={})
        data_2 = parse(result_2)
        print(f"Step 2 result: {json.dumps(data_2, indent=2, ensure_ascii=False)[:500]}")

        # Step 3: Find targeted therapies
        result_3 = await sessions["opentargets-server"].call_tool("get_associated_drugs_by_target_name", arguments={})
        data_3 = parse(result_3)
        print(f"Step 3 result: {json.dumps(data_3, indent=2, ensure_ascii=False)[:500]}")

        # Step 4: Get clinical trial data
        result_4 = await sessions["fda-drug-server"].call_tool("get_clinical_studies_info_by_drug_name", arguments={})
        data_4 = parse(result_4)
        print(f"Step 4 result: {json.dumps(data_4, indent=2, ensure_ascii=False)[:500]}")

        # Step 5: Search clinical evidence
        result_5 = await sessions["search-server"].call_tool("pubmed_search", arguments={})
        data_5 = parse(result_5)
        print(f"Step 5 result: {json.dumps(data_5, indent=2, ensure_ascii=False)[:500]}")

        # Cleanup
        print("Workflow complete!")

if __name__ == "__main__":
    asyncio.run(main())
```
