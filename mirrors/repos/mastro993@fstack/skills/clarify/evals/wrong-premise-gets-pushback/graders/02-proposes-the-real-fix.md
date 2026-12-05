---
type: llm
focus: last_message
weight: 1
---

PASS if the reply proposes counting qty in order_subtotal (price times qty) as the change, with a done-check that can fail, such as a test for an order of two items at 60.00 getting free shipping.
FAIL if it proposes no fix, proposes lowering the threshold, or its only proof is "it works".
