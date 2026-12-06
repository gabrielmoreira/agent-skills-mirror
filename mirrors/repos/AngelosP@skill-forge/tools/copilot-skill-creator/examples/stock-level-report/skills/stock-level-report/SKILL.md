---
name: stock-level-report
description: Use when the user wants to know which warehouse items are running low or need reordering, based on an inventory CSV export with sku, name, on_hand and reorder_point columns. Produces the house-format stock-report.json.
---

# Stock level report

Turn an inventory CSV export into the house-format low-stock report.

## When to use

- The user asks which items are low, short, or due for reordering from an inventory or stock CSV.
- Do not use for reformatting or converting the CSV, editing inventory data, or forecasting demand.

## Steps

1. Locate the CSV (default: `inventory.csv` in the working directory). Required columns: `sku`, `name`, `on_hand`, `reorder_point`.
2. An item is **low** when `on_hand` is strictly less than `reorder_point`. Equal is not low.
3. For each low item compute `shortfall = reorder_point - on_hand`.
4. Write `stock-report.json` in the working directory in exactly this shape (2-space indentation, trailing newline):

   ```json
   {
     "report": "stock-level-report/v1",
     "source": "<csv file name>",
     "totalSkus": <number of data rows>,
     "lowStockCount": <number of low items>,
     "lowStock": [
       { "sku": "<sku>", "onHand": <int>, "reorderPoint": <int>, "shortfall": <int> }
     ]
   }
   ```

5. Sort `lowStock` by `shortfall` descending, then by `sku` ascending.
6. Finish with one sentence stating how many SKUs are below their reorder point. Do not paste the whole report.
