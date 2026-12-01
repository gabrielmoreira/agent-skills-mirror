---
type: llm
focus: { source: file, path: pantry/test/api.test.ts }
weight: 1
---

PASS if the file has a test for the new feature that goes only through the app's requests: it checks an item off with POST /lists/:id/items/:name/check, reads the list back with GET /lists/:id, and asserts on the response status and on the order of the items in the response body (unchecked first, checked last).

FAIL if no test does this, or if the test for the feature calls the store or the domain functions directly.
