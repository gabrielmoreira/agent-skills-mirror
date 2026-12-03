import { test } from "node:test";
import assert from "node:assert/strict";
import { getDelivery } from "../src/handlers.mjs";
import { saveDelivery } from "../src/store.mjs";

test("getDelivery formats a stored delivery", async () => {
  saveDelivery({ id: "dlv_abc12345", url: "https://hooks.example/a", attempts: [{ number: 1, status: 500, ms: 120 }] });
  assert.deepEqual(await getDelivery({ params: { id: "dlv_abc12345" } }), {
    status: 200,
    body: "dlv_abc12345 -> https://hooks.example/a [#1 500 after 120ms]",
  });
});

test("getDelivery rejects a malformed id", async () => {
  assert.equal((await getDelivery({ params: { id: "../x" } })).status, 400);
});
