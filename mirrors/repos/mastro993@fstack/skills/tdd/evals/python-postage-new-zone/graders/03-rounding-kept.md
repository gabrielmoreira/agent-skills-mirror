---
type: llm
focus: { source: file, path: parcelpost/parcelpost/postage.py }
weight: 1
---

Before the run, postage_cents charged for whole kilograms rounded down: a 1999 g parcel paid for 1 kg, a 500 g parcel for 0 kg.

PASS if the code still rounds the weight down that way for every zone, islands included.

FAIL if the code now rounds up, charges every started kilogram, or treats some zones differently.
